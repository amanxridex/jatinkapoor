import secrets
import string
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import HTTPException, status
from psycopg import errors as pg_errors
from app.config import get_settings
from app.schemas.models import BookingCreate, InternalPaymentStatusUpdate
from app.services.availability_service import compute_day_slots, safe_zoneinfo


def generate_booking_reference(now_utc: Optional[datetime] = None) -> str:
    dt = now_utc or datetime.now(timezone.utc)
    alphabet = string.ascii_uppercase + string.digits
    suffix = "".join(secrets.choice(alphabet) for _ in range(6))
    return f"JK-{dt.strftime('%Y%m%d')}-{suffix}"


def calculate_amount_cents(base_price_cents: int, base_duration: int, chosen_duration: int) -> int:
    if chosen_duration == base_duration:
        return int(base_price_cents)
    return max(0, int(round(base_price_cents * (chosen_duration / base_duration))))


def release_expired_reservations(conn) -> int:
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE public.bookings
            SET status = 'expired',
                payment_status = CASE WHEN payment_status = 'pending' THEN 'cancelled' ELSE payment_status END
            WHERE status = 'pending_payment'
              AND reservation_expires_at IS NOT NULL
              AND reservation_expires_at < NOW()
            RETURNING id
            """
        )
        rows = cur.fetchall()
        return len(rows)


def load_availability_context(conn, start_date_utc: datetime, end_date_utc: datetime) -> Dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM public.availability_settings ORDER BY created_at ASC LIMIT 1")
        settings_row = cur.fetchone()
        if not settings_row:
            raise HTTPException(status_code=500, detail="Availability settings are not configured")

        cur.execute("SELECT unavailable_date FROM public.unavailable_dates")
        unavailable_dates = {r["unavailable_date"] for r in cur.fetchall()}

        cur.execute(
            """
            SELECT start_time, end_time FROM public.blocked_time_slots
            WHERE tstzrange(start_time, end_time, '[)') && tstzrange(%s, %s, '[)')
            """,
            (start_date_utc, end_date_utc),
        )
        blocked_slots = [(r["start_time"], r["end_time"]) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT start_time, end_time FROM public.bookings
            WHERE status IN ('pending_payment', 'confirmed')
              AND tstzrange(start_time, end_time, '[)') && tstzrange(%s, %s, '[)')
            """,
            (start_date_utc - timedelta(hours=3), end_date_utc + timedelta(hours=3)),
        )
        booked_intervals = [(r["start_time"], r["end_time"]) for r in cur.fetchall()]

    return {
        "settings_row": settings_row,
        "unavailable_dates": unavailable_dates,
        "blocked_slots": blocked_slots,
        "booked_intervals": booked_intervals,
    }


def create_booking_reservation(conn, payload: BookingCreate) -> Dict[str, Any]:
    settings = get_settings()
    now_utc = datetime.now(timezone.utc)

    # 1. Release expired holds first inside the transaction
    release_expired_reservations(conn)

    with conn.cursor() as cur:
        # 2. Fetch and validate service
        cur.execute(
            "SELECT * FROM public.services WHERE id = %s AND is_active = TRUE",
            (str(payload.service_id),),
        )
        service = cur.fetchone()
        if not service:
            raise HTTPException(status_code=404, detail="Selected consulting service is unavailable")

        if payload.duration_minutes not in service["allowed_durations"]:
            raise HTTPException(
                status_code=400,
                detail=f"Duration {payload.duration_minutes} min is not available for this service",
            )

        # 3. Load availability settings & validate consultation type
        start_utc = payload.start_time.astimezone(timezone.utc)
        end_utc = start_utc + timedelta(minutes=payload.duration_minutes)

        ctx = load_availability_context(
            conn,
            start_utc - timedelta(days=1),
            end_utc + timedelta(days=1),
        )
        avail_settings = ctx["settings_row"]

        if payload.consultation_type == "in_person" and not avail_settings["in_person_enabled"]:
            raise HTTPException(
                status_code=400,
                detail="In-person consultations are currently disabled",
            )

        # 4. Verify slot is genuinely available in consultant's calendar
        consultant_tz = safe_zoneinfo(avail_settings["consultant_timezone"])
        target_date_consultant = start_utc.astimezone(consultant_tz).date()
        day_avail = compute_day_slots(
            target_date=target_date_consultant,
            duration_minutes=payload.duration_minutes,
            visitor_timezone=payload.customer_timezone,
            settings_row=avail_settings,
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
            now_utc=now_utc,
        )

        slot_matches = any(
            abs((s.start_time_utc - start_utc).total_seconds()) < 1
            for s in day_avail.slots
        )
        if not slot_matches:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Selected time slot is no longer available. Please choose another time.",
            )

        # 5. Upsert customer
        cur.execute(
            """
            INSERT INTO public.customers (full_name, email, phone, country, timezone)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (email) DO UPDATE SET
              full_name = EXCLUDED.full_name,
              phone = EXCLUDED.phone,
              country = EXCLUDED.country,
              timezone = EXCLUDED.timezone
            RETURNING id
            """,
            (
                payload.full_name,
                str(payload.email).lower(),
                payload.phone,
                payload.country,
                payload.customer_timezone,
            ),
        )
        customer_id = cur.fetchone()["id"]

        # 6. Calculate CAD amount in integer cents
        amount_cents = calculate_amount_cents(
            service["price_cents"],
            service["duration_minutes"],
            payload.duration_minutes,
        )
        booking_ref = generate_booking_reference(now_utc)
        expires_at = now_utc + timedelta(minutes=settings.booking_hold_minutes)

        try:
            cur.execute(
                """
                INSERT INTO public.bookings (
                  booking_reference, customer_id, service_id, consultation_category,
                  consultation_type, duration_minutes, start_time, end_time,
                  customer_timezone, consultant_timezone, reason_for_help,
                  main_problem, expected_outcome, additional_info,
                  preferred_communication, amount_cents, currency,
                  status, payment_status, reservation_expires_at
                ) VALUES (
                  %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'CAD',
                  'pending_payment', 'pending', %s
                )
                RETURNING *
                """,
                (
                    booking_ref,
                    customer_id,
                    service["id"],
                    service["category"],
                    payload.consultation_type,
                    payload.duration_minutes,
                    start_utc,
                    end_utc,
                    payload.customer_timezone,
                    avail_settings["consultant_timezone"],
                    payload.reason_for_help,
                    payload.main_problem,
                    payload.expected_outcome,
                    payload.additional_info,
                    payload.preferred_communication,
                    amount_cents,
                    expires_at,
                ),
            )
            booking = dict(cur.fetchone())
        except pg_errors.ExclusionViolation:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This time slot was just reserved by another client. Please pick another slot.",
            )

        booking["service_title"] = service["title"]
        booking["customer_name"] = payload.full_name
        booking["customer_email"] = str(payload.email).lower()
        booking["customer_phone"] = payload.phone
        booking["customer_country"] = payload.country
        return booking


def update_booking_payment_status(conn, booking_id: UUID, update: InternalPaymentStatusUpdate) -> Dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM public.bookings WHERE id = %s FOR UPDATE", (str(booking_id),))
        booking = cur.fetchone()
        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found")

        new_booking_status = update.booking_status or booking["status"]
        confirmed_at = booking["confirmed_at"]
        cancelled_at = booking["cancelled_at"]

        if update.payment_status == "succeeded" and new_booking_status == "confirmed" and not confirmed_at:
            confirmed_at = datetime.now(timezone.utc)
        if new_booking_status == "cancelled" and not cancelled_at:
            cancelled_at = datetime.now(timezone.utc)

        cur.execute(
            """
            UPDATE public.bookings
            SET payment_status = %s,
                status = %s,
                confirmed_at = %s,
                cancelled_at = %s
            WHERE id = %s
            RETURNING *
            """,
            (
                update.payment_status,
                new_booking_status,
                confirmed_at,
                cancelled_at,
                str(booking_id),
            ),
        )
        updated_booking = dict(cur.fetchone())

        # Upsert payment record by stripe_checkout_session_id or booking_id
        if update.stripe_checkout_session_id:
            cur.execute(
                """
                INSERT INTO public.payments (
                  booking_id, stripe_checkout_session_id, stripe_payment_intent_id,
                  stripe_charge_id, amount_cents, refunded_amount_cents, currency,
                  status, payment_method_type, last_webhook_event_id, failure_reason,
                  paid_at, refunded_at
                ) VALUES (
                  %s, %s, %s, %s, %s, %s, 'CAD', %s, %s, %s, %s,
                  CASE WHEN %s = 'succeeded' THEN NOW() ELSE NULL END,
                  CASE WHEN %s IN ('refunded', 'partially_refunded') THEN NOW() ELSE NULL END
                )
                ON CONFLICT (stripe_checkout_session_id) DO UPDATE SET
                  stripe_payment_intent_id = COALESCE(EXCLUDED.stripe_payment_intent_id, public.payments.stripe_payment_intent_id),
                  stripe_charge_id = COALESCE(EXCLUDED.stripe_charge_id, public.payments.stripe_charge_id),
                  refunded_amount_cents = COALESCE(EXCLUDED.refunded_amount_cents, public.payments.refunded_amount_cents),
                  status = EXCLUDED.status,
                  payment_method_type = COALESCE(EXCLUDED.payment_method_type, public.payments.payment_method_type),
                  last_webhook_event_id = COALESCE(EXCLUDED.last_webhook_event_id, public.payments.last_webhook_event_id),
                  failure_reason = COALESCE(EXCLUDED.failure_reason, public.payments.failure_reason),
                  paid_at = COALESCE(public.payments.paid_at, EXCLUDED.paid_at),
                  refunded_at = COALESCE(EXCLUDED.refunded_at, public.payments.refunded_at)
                """,
                (
                    str(booking_id),
                    update.stripe_checkout_session_id,
                    update.stripe_payment_intent_id,
                    update.stripe_charge_id,
                    booking["amount_cents"],
                    update.refunded_amount_cents or 0,
                    update.payment_status,
                    update.payment_method_type,
                    update.last_webhook_event_id,
                    update.failure_reason,
                    update.payment_status,
                    update.payment_status,
                ),
            )

        return updated_booking

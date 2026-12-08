from datetime import date, datetime, timezone
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from app.database.connection import get_db_conn, is_pg_available
from app.database.local_sqlite import (
    sqlite_admin_add_unavailable_date,
    sqlite_admin_create_faq,
    sqlite_admin_create_service,
    sqlite_admin_create_testimonial,
    sqlite_admin_dashboard,
    sqlite_admin_delete_faq,
    sqlite_admin_delete_service,
    sqlite_admin_delete_testimonial,
    sqlite_admin_delete_unavailable_date,
    sqlite_admin_get_availability,
    sqlite_admin_list_bookings,
    sqlite_admin_list_contact_messages,
    sqlite_admin_list_services,
    sqlite_admin_update_availability,
    sqlite_admin_update_booking,
    sqlite_admin_update_faq,
    sqlite_admin_update_service,
    sqlite_admin_update_site_setting,
    sqlite_admin_update_testimonial,
)
from app.middleware.auth import get_current_admin
from app.schemas.models import (
    AdminBookingUpdate,
    AvailabilitySettingsOut,
    AvailabilitySettingsUpdate,
    BlockedSlotCreate,
    BookingOut,
    FaqCreate,
    FaqOut,
    ServiceCreate,
    ServiceOut,
    ServiceUpdate,
    SiteSettingUpdate,
    TestimonialCreate,
    TestimonialOut,
    UnavailableDateCreate,
)

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("/dashboard")
def get_dashboard_overview():
    if not is_pg_available():
        return sqlite_admin_dashboard()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                  COUNT(*) AS total_bookings,
                  COUNT(*) FILTER (WHERE status = 'confirmed' AND start_time >= NOW()) AS upcoming_bookings,
                  COUNT(*) FILTER (WHERE status = 'completed') AS completed_bookings,
                  COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_bookings,
                  COALESCE(SUM(amount_cents) FILTER (WHERE payment_status = 'succeeded'), 0) AS total_revenue_cents
                FROM public.bookings
                """
            )
            stats = dict(cur.fetchone())

            cur.execute(
                """
                SELECT b.*, s.title AS service_title,
                       c.full_name AS customer_name, c.email AS customer_email
                FROM public.bookings b
                JOIN public.services s ON s.id = b.service_id
                JOIN public.customers c ON c.id = b.customer_id
                ORDER BY b.created_at DESC
                LIMIT 10
                """
            )
            recent = cur.fetchall()
    return {"stats": stats, "recent_bookings": recent}


@router.get("/bookings", response_model=List[BookingOut])
def admin_list_bookings(
    search: Optional[str] = Query(default=None),
    service_id: Optional[UUID] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
):
    if not is_pg_available():
        return sqlite_admin_list_bookings(search=search, status_filter=status_filter)
    clauses = ["1=1"]
    params: list = []

    if search:
        clauses.append("(b.booking_reference ILIKE %s OR c.full_name ILIKE %s OR c.email ILIKE %s)")
        like = f"%{search.strip()}%"
        params.extend([like, like, like])
    if service_id:
        clauses.append("b.service_id = %s")
        params.append(str(service_id))
    if status_filter:
        clauses.append("b.status = %s")
        params.append(status_filter)
    if date_from:
        clauses.append("b.start_time::date >= %s")
        params.append(date_from)
    if date_to:
        clauses.append("b.start_time::date <= %s")
        params.append(date_to)

    sql = f"""
        SELECT b.*, s.title AS service_title,
               c.full_name AS customer_name, c.email AS customer_email,
               c.phone AS customer_phone, c.country AS customer_country
        FROM public.bookings b
        JOIN public.services s ON s.id = b.service_id
        JOIN public.customers c ON c.id = b.customer_id
        WHERE {' AND '.join(clauses)}
        ORDER BY b.start_time DESC
        LIMIT 200
    """
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


@router.put("/bookings/{booking_id}", response_model=BookingOut)
def admin_update_booking(booking_id: UUID, payload: AdminBookingUpdate):
    if not is_pg_available():
        return sqlite_admin_update_booking(str(booking_id), payload.status)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM public.bookings WHERE id = %s", (str(booking_id),))
            existing = cur.fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Booking not found")

            new_status = payload.status or existing["status"]
            confirmed_at = existing["confirmed_at"]
            cancelled_at = existing["cancelled_at"]
            if new_status == "confirmed" and not confirmed_at:
                confirmed_at = datetime.now(timezone.utc)
            if new_status == "cancelled" and not cancelled_at:
                cancelled_at = datetime.now(timezone.utc)

            cur.execute(
                """
                UPDATE public.bookings
                SET status = %s,
                    cancellation_reason = COALESCE(%s, cancellation_reason),
                    admin_notes = COALESCE(%s, admin_notes),
                    confirmed_at = %s,
                    cancelled_at = %s
                WHERE id = %s
                """,
                (
                    new_status,
                    payload.cancellation_reason,
                    payload.admin_notes,
                    confirmed_at,
                    cancelled_at,
                    str(booking_id),
                ),
            )
            cur.execute(
                """
                SELECT b.*, s.title AS service_title,
                       c.full_name AS customer_name, c.email AS customer_email,
                       c.phone AS customer_phone, c.country AS customer_country
                FROM public.bookings b
                JOIN public.services s ON s.id = b.service_id
                JOIN public.customers c ON c.id = b.customer_id
                WHERE b.id = %s
                """,
                (str(booking_id),),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.get("/services", response_model=List[ServiceOut])
def admin_list_services():
    if not is_pg_available():
        return sqlite_admin_list_services()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM public.services ORDER BY display_order ASC, title ASC")
            return cur.fetchall()


@router.post("/services", response_model=ServiceOut, status_code=201)
def admin_create_service(payload: ServiceCreate):
    if not is_pg_available():
        return sqlite_admin_create_service(payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.services (
                  slug, category, title, short_description, description,
                  target_audience, problems_solved, duration_minutes, allowed_durations,
                  price_cents, currency, is_active, display_order
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'CAD', %s, %s)
                RETURNING *
                """,
                (
                    payload.slug,
                    payload.category,
                    payload.title,
                    payload.short_description,
                    payload.description,
                    payload.target_audience,
                    payload.problems_solved,
                    payload.duration_minutes,
                    payload.allowed_durations,
                    payload.price_cents,
                    payload.is_active,
                    payload.display_order,
                ),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.put("/services/{service_id}", response_model=ServiceOut)
def admin_update_service(service_id: UUID, payload: ServiceUpdate):
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")
    if not is_pg_available():
        return sqlite_admin_update_service(str(service_id), updates)

    set_clauses = ", ".join(f"{k} = %s" for k in updates.keys())
    values = list(updates.values()) + [str(service_id)]

    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"UPDATE public.services SET {set_clauses} WHERE id = %s RETURNING *",
                values,
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Service not found")
        conn.commit()
        return row


@router.delete("/services/{service_id}", status_code=204)
def admin_delete_service(service_id: UUID):
    if not is_pg_available():
        sqlite_admin_delete_service(str(service_id))
        return
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.services WHERE id = %s RETURNING id", (str(service_id),))
            if not cur.fetchone():
                raise HTTPException(status_code=404, detail="Service not found")
        conn.commit()


@router.get("/availability")
def admin_get_availability():
    if not is_pg_available():
        return sqlite_admin_get_availability()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM public.availability_settings ORDER BY created_at ASC LIMIT 1")
            settings_row = cur.fetchone()
            cur.execute("SELECT * FROM public.unavailable_dates ORDER BY unavailable_date ASC")
            unavailable = cur.fetchall()
            cur.execute("SELECT * FROM public.blocked_time_slots ORDER BY start_time ASC")
            blocked = cur.fetchall()
    return {
        "settings": settings_row,
        "unavailable_dates": unavailable,
        "blocked_slots": blocked,
    }


@router.post("/availability", response_model=AvailabilitySettingsOut)
def admin_update_availability(payload: AvailabilitySettingsUpdate):
    if not is_pg_available():
        return sqlite_admin_update_availability(payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM public.availability_settings ORDER BY created_at ASC LIMIT 1")
            existing = cur.fetchone()
            if existing:
                cur.execute(
                    """
                    UPDATE public.availability_settings
                    SET consultant_timezone = %s,
                        working_days = %s,
                        work_start_time = %s,
                        work_end_time = %s,
                        break_start_time = %s,
                        break_end_time = %s,
                        slot_interval_minutes = %s,
                        buffer_minutes = %s,
                        min_advance_hours = %s,
                        max_advance_days = %s,
                        available_durations = %s,
                        in_person_enabled = %s
                    WHERE id = %s
                    RETURNING *
                    """,
                    (
                        payload.consultant_timezone,
                        payload.working_days,
                        payload.work_start_time,
                        payload.work_end_time,
                        payload.break_start_time,
                        payload.break_end_time,
                        payload.slot_interval_minutes,
                        payload.buffer_minutes,
                        payload.min_advance_hours,
                        payload.max_advance_days,
                        payload.available_durations,
                        payload.in_person_enabled,
                        existing["id"],
                    ),
                )
            else:
                cur.execute(
                    """
                    INSERT INTO public.availability_settings (
                      consultant_timezone, working_days, work_start_time, work_end_time,
                      break_start_time, break_end_time, slot_interval_minutes, buffer_minutes,
                      min_advance_hours, max_advance_days, available_durations, in_person_enabled
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING *
                    """,
                    (
                        payload.consultant_timezone,
                        payload.working_days,
                        payload.work_start_time,
                        payload.work_end_time,
                        payload.break_start_time,
                        payload.break_end_time,
                        payload.slot_interval_minutes,
                        payload.buffer_minutes,
                        payload.min_advance_hours,
                        payload.max_advance_days,
                        payload.available_durations,
                        payload.in_person_enabled,
                    ),
                )
            row = cur.fetchone()
        conn.commit()
        return row


@router.post("/unavailable-dates", status_code=201)
def admin_add_unavailable_date(payload: UnavailableDateCreate):
    if not is_pg_available():
        return sqlite_admin_add_unavailable_date(payload.unavailable_date, payload.reason, payload.is_holiday)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.unavailable_dates (unavailable_date, reason, is_holiday)
                VALUES (%s, %s, %s)
                ON CONFLICT (unavailable_date) DO UPDATE SET
                  reason = EXCLUDED.reason,
                  is_holiday = EXCLUDED.is_holiday
                RETURNING *
                """,
                (payload.unavailable_date, payload.reason, payload.is_holiday),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.delete("/unavailable-dates/{date_id}", status_code=204)
def admin_delete_unavailable_date(date_id: UUID):
    if not is_pg_available():
        sqlite_admin_delete_unavailable_date(str(date_id))
        return
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.unavailable_dates WHERE id = %s", (str(date_id),))
        conn.commit()


@router.post("/blocked-slots", status_code=201)
def admin_add_blocked_slot(payload: BlockedSlotCreate):
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.blocked_time_slots (start_time, end_time, reason)
                VALUES (%s, %s, %s)
                RETURNING *
                """,
                (payload.start_time, payload.end_time, payload.reason),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.delete("/blocked-slots/{slot_id}", status_code=204)
def admin_delete_blocked_slot(slot_id: UUID):
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.blocked_time_slots WHERE id = %s", (str(slot_id),))
        conn.commit()


@router.get("/payments")
def admin_list_payments():
    if not is_pg_available():
        return []
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.*, b.booking_reference, c.full_name AS customer_name, c.email AS customer_email
                FROM public.payments p
                JOIN public.bookings b ON b.id = p.booking_id
                JOIN public.customers c ON c.id = b.customer_id
                ORDER BY p.created_at DESC
                LIMIT 200
                """
            )
            return cur.fetchall()


@router.put("/site-settings/{setting_key}")
def admin_update_site_setting(setting_key: str, payload: SiteSettingUpdate):
    if not is_pg_available():
        return sqlite_admin_update_site_setting(setting_key, payload.setting_value)
    import json
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.site_settings (setting_key, setting_value)
                VALUES (%s, %s::jsonb)
                ON CONFLICT (setting_key) DO UPDATE SET
                  setting_value = EXCLUDED.setting_value
                RETURNING *
                """,
                (setting_key, json.dumps(payload.setting_value)),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.post("/faqs", response_model=FaqOut, status_code=201)
def admin_create_faq(payload: FaqCreate):
    if not is_pg_available():
        return sqlite_admin_create_faq(payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.faqs (question, answer, category, is_published, display_order)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING *
                """,
                (payload.question, payload.answer, payload.category, payload.is_published, payload.display_order),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.put("/faqs/{faq_id}", response_model=FaqOut)
def admin_update_faq(faq_id: UUID, payload: FaqCreate):
    if not is_pg_available():
        return sqlite_admin_update_faq(str(faq_id), payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE public.faqs
                SET question = %s, answer = %s, category = %s, is_published = %s, display_order = %s
                WHERE id = %s
                RETURNING *
                """,
                (payload.question, payload.answer, payload.category, payload.is_published, payload.display_order, str(faq_id)),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="FAQ not found")
        conn.commit()
        return row


@router.delete("/faqs/{faq_id}", status_code=204)
def admin_delete_faq(faq_id: UUID):
    if not is_pg_available():
        sqlite_admin_delete_faq(str(faq_id))
        return
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.faqs WHERE id = %s", (str(faq_id),))
        conn.commit()


@router.post("/testimonials", response_model=TestimonialOut, status_code=201)
def admin_create_testimonial(payload: TestimonialCreate):
    if not is_pg_available():
        return sqlite_admin_create_testimonial(payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.testimonials (
                  client_name, client_role, company, quote, rating, is_placeholder, is_published, display_order
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING *
                """,
                (
                    payload.client_name,
                    payload.client_role,
                    payload.company,
                    payload.quote,
                    payload.rating,
                    payload.is_placeholder,
                    payload.is_published,
                    payload.display_order,
                ),
            )
            row = cur.fetchone()
        conn.commit()
        return row


@router.put("/testimonials/{testimonial_id}", response_model=TestimonialOut)
def admin_update_testimonial(testimonial_id: UUID, payload: TestimonialCreate):
    if not is_pg_available():
        return sqlite_admin_update_testimonial(str(testimonial_id), payload)
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE public.testimonials
                SET client_name = %s, client_role = %s, company = %s, quote = %s,
                    rating = %s, is_placeholder = %s, is_published = %s, display_order = %s
                WHERE id = %s
                RETURNING *
                """,
                (
                    payload.client_name,
                    payload.client_role,
                    payload.company,
                    payload.quote,
                    payload.rating,
                    payload.is_placeholder,
                    payload.is_published,
                    payload.display_order,
                    str(testimonial_id),
                ),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Testimonial not found")
        conn.commit()
        return row


@router.delete("/testimonials/{testimonial_id}", status_code=204)
def admin_delete_testimonial(testimonial_id: UUID):
    if not is_pg_available():
        sqlite_admin_delete_testimonial(str(testimonial_id))
        return
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.testimonials WHERE id = %s", (str(testimonial_id),))
        conn.commit()


@router.get("/contact-messages")
def admin_list_contact_messages():
    if not is_pg_available():
        return sqlite_admin_list_contact_messages()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM public.contact_messages ORDER BY created_at DESC LIMIT 200")
            return cur.fetchall()

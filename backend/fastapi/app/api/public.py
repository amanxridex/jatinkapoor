import hmac
from datetime import date, datetime, time, timedelta, timezone
from typing import Dict, List
from uuid import UUID
import jwt
from fastapi import APIRouter, HTTPException, Query, Request, status
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.config import get_settings
from app.database.connection import get_db_conn, is_pg_available
from app.database.local_sqlite import (
    sqlite_create_booking,
    sqlite_day_availability,
    sqlite_get_booking,
    sqlite_get_service,
    sqlite_get_site_settings,
    sqlite_list_faqs,
    sqlite_list_services,
    sqlite_list_testimonials,
    sqlite_month_availability,
    sqlite_submit_contact,
)
from app.schemas.models import (
    BookingCreate,
    BookingOut,
    ContactMessageCreate,
    DayAvailabilityOut,
    FaqOut,
    MonthDaySummary,
    ServiceOut,
    TestimonialOut,
)
from app.services.availability_service import compute_day_slots, compute_month_summary, safe_zoneinfo
from app.services.booking_service import (
    create_booking_reservation,
    load_availability_context,
    release_expired_reservations,
)

limiter = Limiter(key_func=get_remote_address)
router = APIRouter(prefix="/api", tags=["Public"])


@router.get("/services", response_model=List[ServiceOut])
def list_services():
    if not is_pg_available():
        return sqlite_list_services()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT * FROM public.services
                WHERE is_active = TRUE
                ORDER BY display_order ASC, title ASC
                """
            )
            return cur.fetchall()


@router.get("/services/{service_id}", response_model=ServiceOut)
def get_service(service_id: UUID):
    if not is_pg_available():
        return sqlite_get_service(str(service_id))
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM public.services WHERE id = %s AND is_active = TRUE", (str(service_id),))
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Service not found")
            return row


@router.get("/availability", response_model=DayAvailabilityOut)
def get_day_availability(
    date_param: date = Query(..., alias="date"),
    duration: int = Query(60, ge=15, le=240),
    visitor_timezone: str = Query("America/Toronto", alias="timezone"),
):
    if not is_pg_available():
        return sqlite_day_availability(date_param, duration, visitor_timezone)
    with get_db_conn() as conn:
        release_expired_reservations(conn)
        conn.commit()

        with conn.cursor() as cur:
            cur.execute("SELECT consultant_timezone FROM public.availability_settings ORDER BY created_at ASC LIMIT 1")
            tz_row = cur.fetchone()
        c_tz = safe_zoneinfo(tz_row["consultant_timezone"] if tz_row else "America/Toronto")
        day_start = datetime.combine(date_param, time.min, tzinfo=c_tz).astimezone(timezone.utc)
        day_end = datetime.combine(date_param, time.max, tzinfo=c_tz).astimezone(timezone.utc)

        ctx = load_availability_context(conn, day_start, day_end)
        return compute_day_slots(
            target_date=date_param,
            duration_minutes=duration,
            visitor_timezone=visitor_timezone,
            settings_row=ctx["settings_row"],
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
        )


@router.get("/availability/month", response_model=List[MonthDaySummary])
def get_month_availability(
    year: int = Query(..., ge=2024, le=2100),
    month: int = Query(..., ge=1, le=12),
    duration: int = Query(60, ge=15, le=240),
    visitor_timezone: str = Query("America/Toronto", alias="timezone"),
):
    if not is_pg_available():
        return sqlite_month_availability(year, month, duration, visitor_timezone)
    with get_db_conn() as conn:
        release_expired_reservations(conn)
        conn.commit()

        start_dt = datetime(year, month, 1, 0, 0, 0, tzinfo=timezone.utc)
        if month == 12:
            end_dt = datetime(year + 1, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        else:
            end_dt = datetime(year, month + 1, 1, 0, 0, 0, tzinfo=timezone.utc)

        ctx = load_availability_context(conn, start_dt, end_dt)
        return compute_month_summary(
            year=year,
            month=month,
            duration_minutes=duration,
            visitor_timezone=visitor_timezone,
            settings_row=ctx["settings_row"],
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
        )


@router.post("/bookings", response_model=BookingOut, status_code=201)
@limiter.limit("10/minute")
def create_booking(request: Request, payload: BookingCreate):
    if not is_pg_available():
        return sqlite_create_booking(payload)
    with get_db_conn() as conn:
        booking = create_booking_reservation(conn, payload)
        conn.commit()
        return booking


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(booking_id: UUID):
    if not is_pg_available():
        return sqlite_get_booking(str(booking_id))
    with get_db_conn() as conn:
        with conn.cursor() as cur:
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
            if not row:
                raise HTTPException(status_code=404, detail="Booking not found")
            return row


@router.post("/contact", status_code=201)
@limiter.limit("5/minute")
def submit_contact_message(request: Request, payload: ContactMessageCreate):
    if not is_pg_available():
        return sqlite_submit_contact(
            payload.full_name.strip(),
            str(payload.email).lower(),
            payload.phone.strip(),
            payload.subject.strip(),
            payload.message.strip(),
        )
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.contact_messages (full_name, email, phone, subject, message)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, created_at
                """,
                (
                    payload.full_name.strip(),
                    str(payload.email).lower(),
                    payload.phone.strip(),
                    payload.subject.strip(),
                    payload.message.strip(),
                ),
            )
            row = cur.fetchone()
        conn.commit()
    return {"id": str(row["id"]), "message": "Thank you for reaching out. Your message has been received."}


@router.get("/faqs", response_model=List[FaqOut])
def list_faqs():
    if not is_pg_available():
        return sqlite_list_faqs()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT * FROM public.faqs
                WHERE is_published = TRUE
                ORDER BY display_order ASC, created_at ASC
                """
            )
            return cur.fetchall()


@router.get("/testimonials", response_model=List[TestimonialOut])
def list_testimonials():
    if not is_pg_available():
        return sqlite_list_testimonials()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT * FROM public.testimonials
                WHERE is_published = TRUE
                ORDER BY display_order ASC, created_at ASC
                """
            )
            return cur.fetchall()


@router.get("/site-settings")
def get_site_settings() -> Dict[str, dict]:
    if not is_pg_available():
        return sqlite_get_site_settings()
    with get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_key, setting_value FROM public.site_settings")
            rows = cur.fetchall()
            return {r["setting_key"]: r["setting_value"] for r in rows}


class LocalAdminLoginPayload(BaseModel):
    email: str
    password: str


@router.post("/admin/local-login")
def local_admin_login(payload: LocalAdminLoginPayload):
    if is_pg_available():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use Supabase Auth when PostgreSQL is connected",
        )
    settings = get_settings()
    if not settings.local_admin_email or not settings.local_admin_password:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Local admin credentials are not configured in .env",
        )
    email_ok = hmac.compare_digest(payload.email.strip().lower(), settings.local_admin_email.strip().lower())
    pass_ok = hmac.compare_digest(payload.password, settings.local_admin_password)
    if not (email_ok and pass_ok):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "sub": "local-admin-001",
            "email": settings.local_admin_email,
            "role": "authenticated",
            "aud": "authenticated",
            "local_admin": True,
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(hours=8)).timestamp()),
        },
        settings.supabase_jwt_secret,
        algorithm="HS256",
    )
    return {"access_token": token, "token_type": "bearer"}

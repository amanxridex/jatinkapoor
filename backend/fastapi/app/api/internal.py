from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from app.database.connection import get_db_conn, is_pg_available
from app.database.local_sqlite import sqlite_get_booking, sqlite_update_payment_status
from app.middleware.auth import verify_internal_secret
from app.schemas.models import BookingOut, InternalPaymentStatusUpdate
from app.services.booking_service import release_expired_reservations, update_booking_payment_status

router = APIRouter(
    prefix="/api/internal",
    tags=["Internal"],
    dependencies=[Depends(verify_internal_secret)],
)


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_internal_booking(booking_id: UUID):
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


@router.post("/bookings/{booking_id}/payment-status")
def update_internal_payment_status(booking_id: UUID, payload: InternalPaymentStatusUpdate):
    if not is_pg_available():
        updated = sqlite_update_payment_status(str(booking_id), payload)
        return {"status": "ok", "booking": updated}
    with get_db_conn() as conn:
        updated = update_booking_payment_status(conn, booking_id, payload)
        conn.commit()
        return {"status": "ok", "booking": updated}


@router.post("/bookings/release-expired")
def trigger_release_expired():
    if not is_pg_available():
        return {"released_count": 0}
    with get_db_conn() as conn:
        count = release_expired_reservations(conn)
        conn.commit()
        return {"released_count": count}

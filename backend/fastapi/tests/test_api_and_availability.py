from datetime import date, datetime, time, timedelta, timezone
from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app
from app.services.availability_service import compute_day_slots
from app.services.booking_service import calculate_amount_cents

client = TestClient(app)


def _sample_settings():
    return {
        "consultant_timezone": "America/Toronto",
        "working_days": [1, 2, 3, 4, 5],
        "work_start_time": time(9, 0),
        "work_end_time": time(17, 0),
        "break_start_time": time(12, 30),
        "break_end_time": time(13, 30),
        "slot_interval_minutes": 30,
        "buffer_minutes": 15,
        "min_advance_hours": 24,
        "max_advance_days": 60,
        "in_person_enabled": False,
    }


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["currency"] == "CAD"


def test_admin_requires_auth():
    res = client.get("/api/admin/dashboard")
    assert res.status_code == 401


def test_internal_requires_secret():
    res = client.get(f"/api/internal/bookings/{uuid4()}")
    assert res.status_code == 401


def test_booking_validation_rejects_short_reason():
    res = client.post(
        "/api/bookings",
        json={
            "full_name": "Jane Doe",
            "email": "jane@example.com",
            "phone": "+14165550199",
            "country": "Canada",
            "customer_timezone": "America/Toronto",
            "service_id": str(uuid4()),
            "consultation_type": "online_video",
            "duration_minutes": 60,
            "start_time": "2026-12-10T15:00:00Z",
            "reason_for_help": "short",
            "main_problem": "Growth",
            "expected_outcome": "Plan",
            "additional_info": "",
            "preferred_communication": "email",
        },
    )
    assert res.status_code == 422


def test_calculate_amount_cents_cad():
    assert calculate_amount_cents(15000, 60, 60) == 15000
    assert calculate_amount_cents(15000, 60, 30) == 7500
    assert calculate_amount_cents(15000, 60, 90) == 22500


def test_availability_excludes_past_holidays_breaks_and_buffers():
    now_utc = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
    # Past date
    past = compute_day_slots(
        target_date=date(2026, 11, 30),
        duration_minutes=60,
        visitor_timezone="America/Toronto",
        settings_row=_sample_settings(),
        unavailable_dates=set(),
        blocked_slots=[],
        booked_intervals=[],
        now_utc=now_utc,
    )
    assert past.is_available is False
    assert past.reason_unavailable == "Past date"

    # Holiday
    holiday = compute_day_slots(
        target_date=date(2026, 12, 7),
        duration_minutes=60,
        visitor_timezone="America/Toronto",
        settings_row=_sample_settings(),
        unavailable_dates={date(2026, 12, 7)},
        blocked_slots=[],
        booked_intervals=[],
        now_utc=now_utc,
    )
    assert holiday.is_available is False
    assert "Holiday" in (holiday.reason_unavailable or "")

    # Working day with existing booking 10:00-11:00 EST (15:00-16:00 UTC)
    booked = [(datetime(2026, 12, 7, 15, 0, tzinfo=timezone.utc), datetime(2026, 12, 7, 16, 0, tzinfo=timezone.utc))]
    avail = compute_day_slots(
        target_date=date(2026, 12, 7),
        duration_minutes=60,
        visitor_timezone="America/Toronto",
        settings_row=_sample_settings(),
        unavailable_dates=set(),
        blocked_slots=[],
        booked_intervals=booked,
        now_utc=now_utc,
    )
    assert avail.is_available is True
    slot_starts = {s.start_time_utc for s in avail.slots}
    # 10:00 EST (15:00 UTC) and 10:30 EST (15:30 UTC) and 11:00 EST (16:00 UTC within 15m buffer) must be excluded
    assert datetime(2026, 12, 7, 15, 0, tzinfo=timezone.utc) not in slot_starts
    assert datetime(2026, 12, 7, 16, 0, tzinfo=timezone.utc) not in slot_starts
    # Break 12:30-13:30 EST (17:30-18:30 UTC) must exclude 12:00 EST (17:00 UTC) for 60m slot
    assert datetime(2026, 12, 7, 17, 0, tzinfo=timezone.utc) not in slot_starts

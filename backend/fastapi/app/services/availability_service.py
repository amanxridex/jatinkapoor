from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional, Tuple
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from app.schemas.models import DayAvailabilityOut, MonthDaySummary, TimeSlotOut


def safe_zoneinfo(tz_name: str, fallback: str = "America/Toronto") -> ZoneInfo:
    try:
        return ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        return ZoneInfo(fallback)


def _to_pg_weekday(dt_date: date) -> int:
    # Python weekday(): Mon=0..Sun=6 -> Postgres/JS: Sun=0..Sat=6
    return (dt_date.weekday() + 1) % 7


def _overlaps(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    return a_start < b_end and a_end > b_start


def compute_day_slots(
    target_date: date,
    duration_minutes: int,
    visitor_timezone: str,
    settings_row: dict,
    unavailable_dates: set[date],
    blocked_slots: List[Tuple[datetime, datetime]],
    booked_intervals: List[Tuple[datetime, datetime]],
    now_utc: Optional[datetime] = None,
) -> DayAvailabilityOut:
    consultant_tz_name = settings_row["consultant_timezone"]
    consultant_tz = safe_zoneinfo(consultant_tz_name)
    visitor_tz = safe_zoneinfo(visitor_timezone, consultant_tz_name)

    if now_utc is None:
        now_utc = datetime.now(timezone.utc)

    in_person_enabled = bool(settings_row.get("in_person_enabled", False))
    min_advance_hours = int(settings_row["min_advance_hours"])
    max_advance_days = int(settings_row["max_advance_days"])
    buffer_minutes = int(settings_row["buffer_minutes"])
    interval_minutes = int(settings_row["slot_interval_minutes"])
    working_days = set(settings_row["working_days"])

    today_consultant = now_utc.astimezone(consultant_tz).date()

    if target_date < today_consultant:
        return DayAvailabilityOut(
            date=target_date,
            consultant_timezone=consultant_tz_name,
            visitor_timezone=visitor_tz.key,
            in_person_enabled=in_person_enabled,
            is_available=False,
            reason_unavailable="Past date",
            slots=[],
        )

    if target_date > today_consultant + timedelta(days=max_advance_days):
        return DayAvailabilityOut(
            date=target_date,
            consultant_timezone=consultant_tz_name,
            visitor_timezone=visitor_tz.key,
            in_person_enabled=in_person_enabled,
            is_available=False,
            reason_unavailable="Beyond advance booking window",
            slots=[],
        )

    if target_date in unavailable_dates:
        return DayAvailabilityOut(
            date=target_date,
            consultant_timezone=consultant_tz_name,
            visitor_timezone=visitor_tz.key,
            in_person_enabled=in_person_enabled,
            is_available=False,
            reason_unavailable="Holiday or unavailable date",
            slots=[],
        )

    if _to_pg_weekday(target_date) not in working_days:
        return DayAvailabilityOut(
            date=target_date,
            consultant_timezone=consultant_tz_name,
            visitor_timezone=visitor_tz.key,
            in_person_enabled=in_person_enabled,
            is_available=False,
            reason_unavailable="Outside working days",
            slots=[],
        )

    work_start: time = settings_row["work_start_time"]
    work_end: time = settings_row["work_end_time"]
    break_start: Optional[time] = settings_row.get("break_start_time")
    break_end: Optional[time] = settings_row.get("break_end_time")

    day_start_local = datetime.combine(target_date, work_start, tzinfo=consultant_tz)
    day_end_local = datetime.combine(target_date, work_end, tzinfo=consultant_tz)

    break_range_utc: Optional[Tuple[datetime, datetime]] = None
    if break_start and break_end:
        b_start_utc = datetime.combine(target_date, break_start, tzinfo=consultant_tz).astimezone(timezone.utc)
        b_end_utc = datetime.combine(target_date, break_end, tzinfo=consultant_tz).astimezone(timezone.utc)
        break_range_utc = (b_start_utc, b_end_utc)

    earliest_allowed_utc = now_utc + timedelta(hours=min_advance_hours)
    buffer_delta = timedelta(minutes=buffer_minutes)
    duration_delta = timedelta(minutes=duration_minutes)
    step_delta = timedelta(minutes=interval_minutes)

    slots: List[TimeSlotOut] = []
    cursor = day_start_local

    while cursor + duration_delta <= day_end_local:
        slot_start_utc = cursor.astimezone(timezone.utc)
        slot_end_utc = (cursor + duration_delta).astimezone(timezone.utc)

        is_blocked = False
        if slot_start_utc < earliest_allowed_utc:
            is_blocked = True
        elif break_range_utc and _overlaps(slot_start_utc, slot_end_utc, break_range_utc[0], break_range_utc[1]):
            is_blocked = True
        else:
            for b_s, b_e in blocked_slots:
                if _overlaps(slot_start_utc, slot_end_utc, b_s, b_e):
                    is_blocked = True
                    break
            if not is_blocked:
                for bk_s, bk_e in booked_intervals:
                    # Enforce buffer before and after existing bookings
                    if _overlaps(slot_start_utc, slot_end_utc, bk_s - buffer_delta, bk_e + buffer_delta):
                        is_blocked = True
                        break

        if not is_blocked:
            local_start = slot_start_utc.astimezone(visitor_tz)
            local_end = slot_end_utc.astimezone(visitor_tz)
            slots.append(
                TimeSlotOut(
                    start_time_utc=slot_start_utc,
                    end_time_utc=slot_end_utc,
                    start_time_local=local_start.isoformat(),
                    end_time_local=local_end.isoformat(),
                    label=local_start.strftime("%I:%M %p").lstrip("0"),
                    available=True,
                )
            )

        cursor += step_delta

    return DayAvailabilityOut(
        date=target_date,
        consultant_timezone=consultant_tz_name,
        visitor_timezone=visitor_tz.key,
        in_person_enabled=in_person_enabled,
        is_available=len(slots) > 0,
        reason_unavailable=None if slots else "No open time slots remaining",
        slots=slots,
    )


def compute_month_summary(
    year: int,
    month: int,
    duration_minutes: int,
    visitor_timezone: str,
    settings_row: dict,
    unavailable_dates: set[date],
    blocked_slots: List[Tuple[datetime, datetime]],
    booked_intervals: List[Tuple[datetime, datetime]],
    now_utc: Optional[datetime] = None,
) -> List[MonthDaySummary]:
    _, days_in_month = monthrange(year, month)
    summaries: List[MonthDaySummary] = []
    for day in range(1, days_in_month + 1):
        d = date(year, month, day)
        day_result = compute_day_slots(
            target_date=d,
            duration_minutes=duration_minutes,
            visitor_timezone=visitor_timezone,
            settings_row=settings_row,
            unavailable_dates=unavailable_dates,
            blocked_slots=blocked_slots,
            booked_intervals=booked_intervals,
            now_utc=now_utc,
        )
        summaries.append(
            MonthDaySummary(
                date=d,
                has_slots=day_result.is_available,
                reason=day_result.reason_unavailable,
            )
        )
    return summaries

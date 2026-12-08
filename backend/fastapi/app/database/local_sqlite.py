import json
import sqlite3
import uuid
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from app.config import get_settings
from app.schemas.models import BookingCreate, InternalPaymentStatusUpdate
from app.services.availability_service import compute_day_slots, compute_month_summary, safe_zoneinfo
from app.services.booking_service import calculate_amount_cents, generate_booking_reference

DB_PATH = Path(__file__).resolve().parent.parent.parent / "local_consulting.db"
_sqlite_initialized = False


def _get_sqlite_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def init_sqlite_db() -> None:
    global _sqlite_initialized
    if _sqlite_initialized:
        return
    conn = _get_sqlite_conn()
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS services (
              id TEXT PRIMARY KEY,
              slug TEXT NOT NULL UNIQUE,
              category TEXT NOT NULL,
              title TEXT NOT NULL,
              short_description TEXT NOT NULL,
              description TEXT NOT NULL,
              target_audience TEXT NOT NULL,
              problems_solved TEXT NOT NULL,
              duration_minutes INTEGER NOT NULL,
              allowed_durations TEXT NOT NULL,
              price_cents INTEGER NOT NULL,
              currency TEXT NOT NULL DEFAULT 'CAD',
              is_active INTEGER NOT NULL DEFAULT 1,
              display_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS customers (
              id TEXT PRIMARY KEY,
              full_name TEXT NOT NULL,
              email TEXT NOT NULL UNIQUE,
              phone TEXT NOT NULL,
              country TEXT NOT NULL,
              timezone TEXT NOT NULL,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS availability_settings (
              id TEXT PRIMARY KEY,
              consultant_timezone TEXT NOT NULL,
              working_days TEXT NOT NULL,
              work_start_time TEXT NOT NULL,
              work_end_time TEXT NOT NULL,
              break_start_time TEXT,
              break_end_time TEXT,
              slot_interval_minutes INTEGER NOT NULL,
              buffer_minutes INTEGER NOT NULL,
              min_advance_hours INTEGER NOT NULL,
              max_advance_days INTEGER NOT NULL,
              available_durations TEXT NOT NULL,
              in_person_enabled INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS unavailable_dates (
              id TEXT PRIMARY KEY,
              unavailable_date TEXT NOT NULL UNIQUE,
              reason TEXT NOT NULL,
              is_holiday INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS blocked_time_slots (
              id TEXT PRIMARY KEY,
              start_time TEXT NOT NULL,
              end_time TEXT NOT NULL,
              reason TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS bookings (
              id TEXT PRIMARY KEY,
              booking_reference TEXT NOT NULL UNIQUE,
              customer_id TEXT NOT NULL,
              service_id TEXT NOT NULL,
              consultation_category TEXT NOT NULL,
              consultation_type TEXT NOT NULL,
              duration_minutes INTEGER NOT NULL,
              start_time TEXT NOT NULL,
              end_time TEXT NOT NULL,
              customer_timezone TEXT NOT NULL,
              consultant_timezone TEXT NOT NULL,
              reason_for_help TEXT NOT NULL,
              main_problem TEXT NOT NULL,
              expected_outcome TEXT NOT NULL,
              additional_info TEXT NOT NULL,
              preferred_communication TEXT NOT NULL,
              amount_cents INTEGER NOT NULL,
              currency TEXT NOT NULL DEFAULT 'CAD',
              status TEXT NOT NULL DEFAULT 'pending_payment',
              payment_status TEXT NOT NULL DEFAULT 'pending',
              reservation_expires_at TEXT,
              confirmed_at TEXT,
              cancelled_at TEXT,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
              id TEXT PRIMARY KEY,
              full_name TEXT NOT NULL,
              email TEXT NOT NULL,
              phone TEXT NOT NULL,
              subject TEXT NOT NULL,
              message TEXT NOT NULL,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS faqs (
              id TEXT PRIMARY KEY,
              question TEXT NOT NULL,
              answer TEXT NOT NULL,
              category TEXT NOT NULL,
              is_published INTEGER NOT NULL DEFAULT 1,
              display_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS testimonials (
              id TEXT PRIMARY KEY,
              client_name TEXT NOT NULL,
              client_role TEXT NOT NULL,
              company TEXT NOT NULL,
              quote TEXT NOT NULL,
              rating INTEGER NOT NULL,
              is_placeholder INTEGER NOT NULL DEFAULT 1,
              is_published INTEGER NOT NULL DEFAULT 1,
              display_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS site_settings (
              setting_key TEXT PRIMARY KEY,
              setting_value TEXT NOT NULL
            );
            """
        )

        # Seed availability_settings if empty
        if cur.execute("SELECT COUNT(*) FROM availability_settings").fetchone()[0] == 0:
            cur.execute(
                """
                INSERT INTO availability_settings VALUES (
                  ?, 'America/Toronto', '[1,2,3,4,5]', '09:00:00', '17:00:00',
                  '12:30:00', '13:30:00', 30, 15, 24, 60, '[30,60,90]', 0
                )
                """,
                (str(uuid.uuid4()),),
            )

        # Seed 10 services if empty
        if cur.execute("SELECT COUNT(*) FROM services").fetchone()[0] == 0:
            seed_services = [
                ("00000000-0000-0000-0000-000000000001", "business-consulting", "Business Consulting", "Business Consulting",
                 "Structured operational clarity, revenue alignment, and sustainable business growth guidance.",
                 "A focused consultation designed to examine your business model, operational bottlenecks, and growth priorities.",
                 "Business owners, founders, and team leads.", ["Operational bottlenecks", "Revenue clarity", "Process optimization"], 60, [30, 60, 90], 15000, 1),
                ("00000000-0000-0000-0000-000000000002", "strategy-consulting", "Strategy Consulting", "Strategy Consulting",
                 "Actionable strategic planning, market positioning, and long-term roadmap design.",
                 "Work through high-stakes strategic decisions, competitive positioning, and prioritization frameworks.",
                 "Executives and entrepreneurs.", ["Strategic roadmap planning", "Market positioning", "Risk assessment"], 60, [30, 60, 90], 20000, 2),
                ("00000000-0000-0000-0000-000000000003", "career-consulting", "Career Consulting", "Career Consulting",
                 "Thoughtful career direction, transition planning, and positioning for your next role.",
                 "Dedicated one-on-one guidance to clarify your career trajectory and build a practical action plan.",
                 "Professionals and career changers.", ["Career transition planning", "Role evaluation", "Career roadmap"], 60, [30, 60, 90], 10000, 3),
                ("00000000-0000-0000-0000-000000000004", "professional-development", "Professional Development", "Professional Development",
                 "Leadership communication, stakeholder alignment, and workplace effectiveness.",
                 "Build practical skills in executive communication, time management, and cross-functional leadership.",
                 "Managers and rising leaders.", ["Leadership communication", "Stakeholder management", "Productivity systems"], 60, [30, 60, 90], 10000, 4),
                ("00000000-0000-0000-0000-000000000005", "personal-growth-consulting", "Personal Growth Consulting", "Personal Growth Consulting",
                 "Goal clarity, habit architecture, and balanced personal-professional alignment.",
                 "A supportive, structured session focused on clarifying personal priorities and overcoming decision fatigue.",
                 "Individuals seeking clarity and structure.", ["Goal setting", "Habit design", "Work-life alignment"], 45, [30, 45, 60], 8500, 5),
                ("00000000-0000-0000-0000-000000000006", "startup-consulting", "Startup Consulting", "Startup Consulting",
                 "Idea validation, MVP scoping, and early-stage execution strategy.",
                 "Turn early concepts into structured execution plans with clear MVP scope and go-to-market sequencing.",
                 "Early-stage founders and builders.", ["Idea validation", "MVP scoping", "Go-to-market planning"], 60, [30, 60, 90], 15000, 6),
                ("00000000-0000-0000-0000-000000000007", "technology-consulting", "Technology Consulting", "Technology Consulting",
                 "Practical technology selection, architecture guidance, and systems alignment.",
                 "Objective guidance on software architecture, build-vs-buy decisions, and aligning technical choices with business outcomes.",
                 "Founders and product owners.", ["Tech stack selection", "System architecture", "Technical roadmap"], 60, [30, 60, 90], 17500, 7),
                ("00000000-0000-0000-0000-000000000008", "digital-transformation-consulting", "Digital Transformation Consulting", "Digital Transformation Consulting",
                 "Modernizing workflows, digital tooling adoption, and process automation.",
                 "Assess manual workflows and fragmented tools to design a practical, phased modernization plan.",
                 "Growing organizations.", ["Workflow digitization", "Tool consolidation", "Automation"], 60, [30, 60, 90], 17500, 8),
                ("00000000-0000-0000-0000-000000000009", "project-management-consulting", "Project Management Consulting", "Project Management Consulting",
                 "Delivery frameworks, milestone planning, and getting stalled projects back on track.",
                 "Diagnose delivery bottlenecks, establish clear milestones, and structure complex initiatives.",
                 "Project leads and teams.", ["Scope recovery", "Milestone planning", "Delivery governance"], 60, [30, 60, 90], 12500, 9),
                ("00000000-0000-0000-0000-000000000010", "general-consultation", "General Consultation", "General Consultation",
                 "An open, multi-domain discovery session for any question, challenge, or goal.",
                 "Book a general consultation to discuss your situation openly and leave with a clear, structured path forward.",
                 "Anyone seeking multi-domain guidance.", ["Exploratory problem-solving", "Second-opinion review", "Next-step prioritization"], 30, [30, 60], 5000, 10),
            ]
            for s in seed_services:
                cur.execute(
                    """
                    INSERT INTO services VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAD', 1, ?)
                    """,
                    (s[0], s[1], s[2], s[3], s[4], s[5], s[6], json.dumps(s[7]), s[8], json.dumps(s[9]), s[10], s[11]),
                )

        # Seed FAQs if empty
        if cur.execute("SELECT COUNT(*) FROM faqs").fetchone()[0] == 0:
            for idx, (q, a, cat) in enumerate([
                ("How do online consultations work?", "Once you select your service, date, and time and complete checkout in CAD, your booking is confirmed automatically.", "Booking"),
                ("What currency are prices listed in?", "All consultation rates are listed and processed in Canadian Dollars (CAD) via secure Stripe Checkout.", "Payments"),
                ("What timezone are appointment times shown in?", "The booking calendar automatically detects your local timezone while storing all appointments accurately in UTC.", "Scheduling"),
            ], start=1):
                cur.execute("INSERT INTO faqs VALUES (?, ?, ?, ?, 1, ?)", (str(uuid.uuid4()), q, a, cat, idx))

        # Seed placeholder testimonials if empty
        if cur.execute("SELECT COUNT(*) FROM testimonials").fetchone()[0] == 0:
            cur.execute(
                "INSERT INTO testimonials VALUES (?, 'Sample Client A (Placeholder)', 'Operations Lead', 'Sample Organization', 'Placeholder testimonial: Replace with verified client feedback from the Admin Dashboard once available.', 5, 1, 1, 1)",
                (str(uuid.uuid4()),),
            )

        # Seed site_settings if empty
        if cur.execute("SELECT COUNT(*) FROM site_settings").fetchone()[0] == 0:
            default_settings = {
                "homepage": {
                    "brand_name": "Jatin Kapoor",
                    "headline": "Clarity. Strategy. Growth. Your Goals, My Expertise.",
                    "subheadline": "Multi-domain consulting for individuals, professionals, entrepreneurs, and businesses seeking structured guidance and measurable progress.",
                    "cta_primary": "Book a Consultation",
                    "cta_secondary": "Explore Services",
                    "profile_image_placeholder_text": "Multi-Domain Consultant & Advisor",
                },
                "about": {
                    "intro": "Jatin Kapoor provides structured, practical consulting across business, strategy, career, technology, and personal growth.",
                    "background": "Placeholder: Add verified professional background, domain experience, and career milestones through the Admin Dashboard.",
                    "mission": "To deliver clear, actionable, and honest guidance that helps clients move from uncertainty to confident execution.",
                    "vision": "To be a trusted multi-domain advisory partner for ambitious individuals and growing organizations.",
                    "approach": "Every engagement begins with listening carefully to your context, identifying core constraints, and designing a practical path forward.",
                    "values": ["Clarity over complexity", "Practical execution", "Confidentiality & integrity", "Client-centered focus"],
                    "achievements": [
                        "Placeholder achievement 1 — Edit in Admin Dashboard",
                        "Placeholder achievement 2 — Edit in Admin Dashboard",
                        "Placeholder achievement 3 — Edit in Admin Dashboard",
                    ],
                },
                "contact": {
                    "email": "consult@jatinkapoor.example",
                    "phone": "+1 (416) 555-0100",
                    "location": "Toronto, Ontario, Canada (Online Worldwide)",
                    "office_hours": "Monday – Friday, 9:00 AM – 5:00 PM EST/EDT",
                },
            }
            for k, v in default_settings.items():
                cur.execute("INSERT INTO site_settings VALUES (?, ?)", (k, json.dumps(v)))

        conn.commit()
        _sqlite_initialized = True
    finally:
        conn.close()


def _row_to_service(r: sqlite3.Row) -> dict:
    return {
        "id": r["id"],
        "slug": r["slug"],
        "category": r["category"],
        "title": r["title"],
        "short_description": r["short_description"],
        "description": r["description"],
        "target_audience": r["target_audience"],
        "problems_solved": json.loads(r["problems_solved"]),
        "duration_minutes": r["duration_minutes"],
        "allowed_durations": json.loads(r["allowed_durations"]),
        "price_cents": r["price_cents"],
        "currency": r["currency"],
        "is_active": bool(r["is_active"]),
        "display_order": r["display_order"],
    }


def _load_sqlite_avail_context(conn: sqlite3.Connection) -> dict:
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE bookings
        SET status = 'expired',
            payment_status = CASE WHEN payment_status = 'pending' THEN 'cancelled' ELSE payment_status END
        WHERE status = 'pending_payment'
          AND reservation_expires_at IS NOT NULL
          AND reservation_expires_at < ?
        """,
        (datetime.now(timezone.utc).isoformat(),),
    )
    conn.commit()

    row = cur.execute("SELECT * FROM availability_settings LIMIT 1").fetchone()
    settings_row = {
        "consultant_timezone": row["consultant_timezone"],
        "working_days": json.loads(row["working_days"]),
        "work_start_time": time.fromisoformat(row["work_start_time"]),
        "work_end_time": time.fromisoformat(row["work_end_time"]),
        "break_start_time": time.fromisoformat(row["break_start_time"]) if row["break_start_time"] else None,
        "break_end_time": time.fromisoformat(row["break_end_time"]) if row["break_end_time"] else None,
        "slot_interval_minutes": row["slot_interval_minutes"],
        "buffer_minutes": row["buffer_minutes"],
        "min_advance_hours": row["min_advance_hours"],
        "max_advance_days": row["max_advance_days"],
        "in_person_enabled": bool(row["in_person_enabled"]),
    }

    unavail = {date.fromisoformat(r["unavailable_date"]) for r in cur.execute("SELECT unavailable_date FROM unavailable_dates")}
    blocked = [
        (datetime.fromisoformat(r["start_time"]), datetime.fromisoformat(r["end_time"]))
        for r in cur.execute("SELECT start_time, end_time FROM blocked_time_slots")
    ]
    booked = [
        (datetime.fromisoformat(r["start_time"]), datetime.fromisoformat(r["end_time"]))
        for r in cur.execute("SELECT start_time, end_time FROM bookings WHERE status IN ('pending_payment', 'confirmed')")
    ]
    return {
        "settings_row": settings_row,
        "unavailable_dates": unavail,
        "blocked_slots": blocked,
        "booked_intervals": booked,
    }


def sqlite_list_services() -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM services WHERE is_active = 1 ORDER BY display_order ASC").fetchall()
        return [_row_to_service(r) for r in rows]
    finally:
        conn.close()


def sqlite_get_service(service_id: str) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM services WHERE id = ? AND is_active = 1", (service_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Service not found")
        return _row_to_service(row)
    finally:
        conn.close()


def sqlite_day_availability(target_date: date, duration: int, visitor_tz: str):
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        ctx = _load_sqlite_avail_context(conn)
        return compute_day_slots(
            target_date=target_date,
            duration_minutes=duration,
            visitor_timezone=visitor_tz,
            settings_row=ctx["settings_row"],
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
        )
    finally:
        conn.close()


def sqlite_month_availability(year: int, month: int, duration: int, visitor_tz: str):
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        ctx = _load_sqlite_avail_context(conn)
        return compute_month_summary(
            year=year,
            month=month,
            duration_minutes=duration,
            visitor_timezone=visitor_tz,
            settings_row=ctx["settings_row"],
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
        )
    finally:
        conn.close()


def sqlite_create_booking(payload: BookingCreate) -> dict:
    init_sqlite_db()
    settings = get_settings()
    now_utc = datetime.now(timezone.utc)
    conn = _get_sqlite_conn()
    try:
        ctx = _load_sqlite_avail_context(conn)
        svc_row = conn.execute("SELECT * FROM services WHERE id = ? AND is_active = 1", (str(payload.service_id),)).fetchone()
        if not svc_row:
            raise HTTPException(status_code=404, detail="Selected consulting service is unavailable")
        svc = _row_to_service(svc_row)

        if payload.duration_minutes not in svc["allowed_durations"]:
            raise HTTPException(status_code=400, detail="Invalid duration for this service")

        if payload.consultation_type == "in_person" and not ctx["settings_row"]["in_person_enabled"]:
            raise HTTPException(status_code=400, detail="In-person consultations are currently disabled")

        start_utc = payload.start_time.astimezone(timezone.utc)
        end_utc = start_utc + timedelta(minutes=payload.duration_minutes)

        consultant_tz = safe_zoneinfo(ctx["settings_row"]["consultant_timezone"])
        day_avail = compute_day_slots(
            target_date=start_utc.astimezone(consultant_tz).date(),
            duration_minutes=payload.duration_minutes,
            visitor_timezone=payload.customer_timezone,
            settings_row=ctx["settings_row"],
            unavailable_dates=ctx["unavailable_dates"],
            blocked_slots=ctx["blocked_slots"],
            booked_intervals=ctx["booked_intervals"],
            now_utc=now_utc,
        )
        if not any(abs((s.start_time_utc - start_utc).total_seconds()) < 1 for s in day_avail.slots):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Selected time slot is no longer available.")

        email_lower = str(payload.email).lower()
        existing_cust = conn.execute("SELECT id FROM customers WHERE email = ?", (email_lower,)).fetchone()
        if existing_cust:
            customer_id = existing_cust["id"]
            conn.execute(
                "UPDATE customers SET full_name=?, phone=?, country=?, timezone=? WHERE id=?",
                (payload.full_name, payload.phone, payload.country, payload.customer_timezone, customer_id),
            )
        else:
            customer_id = str(uuid.uuid4())
            conn.execute(
                "INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?)",
                (customer_id, payload.full_name, email_lower, payload.phone, payload.country, payload.customer_timezone, now_utc.isoformat()),
            )

        booking_id = str(uuid.uuid4())
        booking_ref = generate_booking_reference(now_utc)
        amount_cents = calculate_amount_cents(svc["price_cents"], svc["duration_minutes"], payload.duration_minutes)
        expires_at = (now_utc + timedelta(minutes=settings.booking_hold_minutes)).isoformat()

        conn.execute(
            """
            INSERT INTO bookings VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAD', 'pending_payment', 'pending', ?, NULL, NULL, ?
            )
            """,
            (
                booking_id, booking_ref, customer_id, svc["id"], svc["category"], payload.consultation_type,
                payload.duration_minutes, start_utc.isoformat(), end_utc.isoformat(),
                payload.customer_timezone, ctx["settings_row"]["consultant_timezone"],
                payload.reason_for_help, payload.main_problem, payload.expected_outcome,
                payload.additional_info, payload.preferred_communication, amount_cents,
                expires_at, now_utc.isoformat(),
            ),
        )
        conn.commit()
        return sqlite_get_booking(booking_id)
    finally:
        conn.close()


def sqlite_get_booking(booking_id: str) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        r = conn.execute(
            """
            SELECT b.*, s.title AS service_title, c.full_name AS customer_name,
                   c.email AS customer_email, c.phone AS customer_phone, c.country AS customer_country
            FROM bookings b
            JOIN services s ON s.id = b.service_id
            JOIN customers c ON c.id = b.customer_id
            WHERE b.id = ?
            """,
            (booking_id,),
        ).fetchone()
        if not r:
            raise HTTPException(status_code=404, detail="Booking not found")
        return dict(r)
    finally:
        conn.close()


def sqlite_update_payment_status(booking_id: str, update: InternalPaymentStatusUpdate) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        r = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
        if not r:
            raise HTTPException(status_code=404, detail="Booking not found")
        new_status = update.booking_status or r["status"]
        confirmed_at = r["confirmed_at"] or (datetime.now(timezone.utc).isoformat() if update.payment_status == "succeeded" else None)
        conn.execute(
            "UPDATE bookings SET payment_status=?, status=?, confirmed_at=? WHERE id=?",
            (update.payment_status, new_status, confirmed_at, booking_id),
        )
        conn.commit()
        return sqlite_get_booking(booking_id)
    finally:
        conn.close()


def sqlite_submit_contact(full_name: str, email: str, phone: str, subject: str, message: str) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        msg_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO contact_messages VALUES (?, ?, ?, ?, ?, ?, ?)",
            (msg_id, full_name, email, phone, subject, message, datetime.now(timezone.utc).isoformat()),
        )
        conn.commit()
        return {"id": msg_id, "message": "Thank you for reaching out. Your message has been received."}
    finally:
        conn.close()


def sqlite_list_faqs() -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM faqs WHERE is_published = 1 ORDER BY display_order ASC").fetchall()
        return [{**dict(r), "is_published": bool(r["is_published"])} for r in rows]
    finally:
        conn.close()


def sqlite_list_testimonials() -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM testimonials WHERE is_published = 1 ORDER BY display_order ASC").fetchall()
        return [{**dict(r), "is_placeholder": bool(r["is_placeholder"]), "is_published": bool(r["is_published"])} for r in rows]
    finally:
        conn.close()


def sqlite_admin_dashboard() -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        now_iso = datetime.now(timezone.utc).isoformat()
        total = conn.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        upcoming = conn.execute("SELECT COUNT(*) FROM bookings WHERE status='confirmed' AND start_time >= ?", (now_iso,)).fetchone()[0]
        completed = conn.execute("SELECT COUNT(*) FROM bookings WHERE status='completed'").fetchone()[0]
        cancelled = conn.execute("SELECT COUNT(*) FROM bookings WHERE status='cancelled'").fetchone()[0]
        rev = conn.execute("SELECT COALESCE(SUM(amount_cents), 0) FROM bookings WHERE payment_status='succeeded'").fetchone()[0]
        recent = conn.execute(
            """
            SELECT b.*, s.title AS service_title, c.full_name AS customer_name, c.email AS customer_email
            FROM bookings b
            JOIN services s ON s.id = b.service_id
            JOIN customers c ON c.id = b.customer_id
            ORDER BY b.created_at DESC LIMIT 10
            """
        ).fetchall()
        return {
            "stats": {
                "total_bookings": total,
                "upcoming_bookings": upcoming,
                "completed_bookings": completed,
                "cancelled_bookings": cancelled,
                "total_revenue_cents": rev,
            },
            "recent_bookings": [dict(r) for r in recent],
        }
    finally:
        conn.close()


def sqlite_admin_list_bookings(search: Optional[str] = None, status_filter: Optional[str] = None) -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        clauses = ["1=1"]
        params: list = []
        if search:
            clauses.append("(b.booking_reference LIKE ? OR c.full_name LIKE ? OR c.email LIKE ?)")
            like = f"%{search.strip()}%"
            params.extend([like, like, like])
        if status_filter:
            clauses.append("b.status = ?")
            params.append(status_filter)
        rows = conn.execute(
            f"""
            SELECT b.*, s.title AS service_title, c.full_name AS customer_name,
                   c.email AS customer_email, c.phone AS customer_phone, c.country AS customer_country
            FROM bookings b
            JOIN services s ON s.id = b.service_id
            JOIN customers c ON c.id = b.customer_id
            WHERE {' AND '.join(clauses)}
            ORDER BY b.start_time DESC LIMIT 200
            """,
            params,
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def sqlite_admin_update_booking(booking_id: str, new_status: Optional[str]) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        existing = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Booking not found")
        if new_status:
            conn.execute("UPDATE bookings SET status = ? WHERE id = ?", (new_status, booking_id))
            conn.commit()
        return sqlite_get_booking(booking_id)
    finally:
        conn.close()


def sqlite_admin_list_services() -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM services ORDER BY display_order ASC, title ASC").fetchall()
        return [_row_to_service(r) for r in rows]
    finally:
        conn.close()


def sqlite_admin_create_service(payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        svc_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO services VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAD', ?, ?)",
            (
                svc_id, payload.slug, payload.category, payload.title, payload.short_description,
                payload.description, payload.target_audience, json.dumps(payload.problems_solved),
                payload.duration_minutes, json.dumps(payload.allowed_durations), payload.price_cents,
                1 if payload.is_active else 0, payload.display_order,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM services WHERE id = ?", (svc_id,)).fetchone()
        return _row_to_service(row)
    finally:
        conn.close()


def sqlite_admin_update_service(service_id: str, updates: dict) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM services WHERE id = ?", (service_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Service not found")
        cols = []
        vals = []
        for k, v in updates.items():
            if k in ("problems_solved", "allowed_durations"):
                v = json.dumps(v)
            elif k == "is_active":
                v = 1 if v else 0
            cols.append(f"{k} = ?")
            vals.append(v)
        vals.append(service_id)
        conn.execute(f"UPDATE services SET {', '.join(cols)} WHERE id = ?", vals)
        conn.commit()
        return _row_to_service(conn.execute("SELECT * FROM services WHERE id = ?", (service_id,)).fetchone())
    finally:
        conn.close()


def sqlite_admin_get_availability() -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM availability_settings LIMIT 1").fetchone()
        settings_dict = {
            "id": row["id"],
            "consultant_timezone": row["consultant_timezone"],
            "working_days": json.loads(row["working_days"]),
            "work_start_time": row["work_start_time"],
            "work_end_time": row["work_end_time"],
            "break_start_time": row["break_start_time"],
            "break_end_time": row["break_end_time"],
            "slot_interval_minutes": row["slot_interval_minutes"],
            "buffer_minutes": row["buffer_minutes"],
            "min_advance_hours": row["min_advance_hours"],
            "max_advance_days": row["max_advance_days"],
            "available_durations": json.loads(row["available_durations"]),
            "in_person_enabled": bool(row["in_person_enabled"]),
        }
        unavail = [dict(r) for r in conn.execute("SELECT * FROM unavailable_dates ORDER BY unavailable_date ASC").fetchall()]
        blocked = [dict(r) for r in conn.execute("SELECT * FROM blocked_time_slots ORDER BY start_time ASC").fetchall()]
        return {"settings": settings_dict, "unavailable_dates": unavail, "blocked_slots": blocked}
    finally:
        conn.close()


def sqlite_admin_update_availability(payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        row = conn.execute("SELECT id FROM availability_settings LIMIT 1").fetchone()
        conn.execute(
            """
            UPDATE availability_settings
            SET consultant_timezone=?, working_days=?, work_start_time=?, work_end_time=?,
                break_start_time=?, break_end_time=?, slot_interval_minutes=?, buffer_minutes=?,
                min_advance_hours=?, max_advance_days=?, available_durations=?, in_person_enabled=?
            WHERE id=?
            """,
            (
                payload.consultant_timezone,
                json.dumps(payload.working_days),
                payload.work_start_time.isoformat(),
                payload.work_end_time.isoformat(),
                payload.break_start_time.isoformat() if payload.break_start_time else None,
                payload.break_end_time.isoformat() if payload.break_end_time else None,
                payload.slot_interval_minutes,
                payload.buffer_minutes,
                payload.min_advance_hours,
                payload.max_advance_days,
                json.dumps(payload.available_durations),
                1 if payload.in_person_enabled else 0,
                row["id"],
            ),
        )
        conn.commit()
        return sqlite_admin_get_availability()["settings"]
    finally:
        conn.close()


def sqlite_admin_add_unavailable_date(u_date: date, reason: str, is_holiday: bool) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        d_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO unavailable_dates VALUES (?, ?, ?, ?)
            ON CONFLICT(unavailable_date) DO UPDATE SET reason=excluded.reason, is_holiday=excluded.is_holiday
            """,
            (d_id, u_date.isoformat(), reason, 1 if is_holiday else 0),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM unavailable_dates WHERE unavailable_date = ?", (u_date.isoformat(),)).fetchone()
        return dict(row)
    finally:
        conn.close()


def sqlite_admin_delete_unavailable_date(date_id: str) -> None:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        conn.execute("DELETE FROM unavailable_dates WHERE id = ?", (date_id,))
        conn.commit()
    finally:
        conn.close()


def sqlite_admin_delete_service(service_id: str) -> None:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        cur = conn.execute("DELETE FROM services WHERE id = ?", (service_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Service not found")
        conn.commit()
    finally:
        conn.close()


def sqlite_get_site_settings() -> Dict[str, dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT setting_key, setting_value FROM site_settings").fetchall()
        return {r["setting_key"]: json.loads(r["setting_value"]) for r in rows}
    finally:
        conn.close()


def sqlite_admin_update_site_setting(setting_key: str, setting_value: dict) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        existing = conn.execute("SELECT setting_value FROM site_settings WHERE setting_key = ?", (setting_key,)).fetchone()
        merged = {**(json.loads(existing["setting_value"]) if existing else {}), **setting_value}
        conn.execute(
            "INSERT INTO site_settings VALUES (?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value",
            (setting_key, json.dumps(merged)),
        )
        conn.commit()
        return {"setting_key": setting_key, "setting_value": merged}
    finally:
        conn.close()


def sqlite_admin_create_faq(payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        fid = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO faqs VALUES (?, ?, ?, ?, ?, ?)",
            (fid, payload.question, payload.answer, payload.category, 1 if payload.is_published else 0, payload.display_order),
        )
        conn.commit()
        r = conn.execute("SELECT * FROM faqs WHERE id = ?", (fid,)).fetchone()
        return {**dict(r), "is_published": bool(r["is_published"])}
    finally:
        conn.close()


def sqlite_admin_update_faq(faq_id: str, payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        cur = conn.execute(
            "UPDATE faqs SET question=?, answer=?, category=?, is_published=?, display_order=? WHERE id=?",
            (payload.question, payload.answer, payload.category, 1 if payload.is_published else 0, payload.display_order, faq_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="FAQ not found")
        conn.commit()
        r = conn.execute("SELECT * FROM faqs WHERE id = ?", (faq_id,)).fetchone()
        return {**dict(r), "is_published": bool(r["is_published"])}
    finally:
        conn.close()


def sqlite_admin_delete_faq(faq_id: str) -> None:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        conn.execute("DELETE FROM faqs WHERE id = ?", (faq_id,))
        conn.commit()
    finally:
        conn.close()


def sqlite_admin_create_testimonial(payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        tid = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO testimonials VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                tid, payload.client_name, payload.client_role, payload.company, payload.quote,
                payload.rating, 1 if payload.is_placeholder else 0, 1 if payload.is_published else 0, payload.display_order,
            ),
        )
        conn.commit()
        r = conn.execute("SELECT * FROM testimonials WHERE id = ?", (tid,)).fetchone()
        return {**dict(r), "is_placeholder": bool(r["is_placeholder"]), "is_published": bool(r["is_published"])}
    finally:
        conn.close()


def sqlite_admin_update_testimonial(tid: str, payload: Any) -> dict:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        cur = conn.execute(
            """
            UPDATE testimonials
            SET client_name=?, client_role=?, company=?, quote=?, rating=?, is_placeholder=?, is_published=?, display_order=?
            WHERE id=?
            """,
            (
                payload.client_name, payload.client_role, payload.company, payload.quote,
                payload.rating, 1 if payload.is_placeholder else 0, 1 if payload.is_published else 0,
                payload.display_order, tid,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Testimonial not found")
        conn.commit()
        r = conn.execute("SELECT * FROM testimonials WHERE id = ?", (tid,)).fetchone()
        return {**dict(r), "is_placeholder": bool(r["is_placeholder"]), "is_published": bool(r["is_published"])}
    finally:
        conn.close()


def sqlite_admin_delete_testimonial(tid: str) -> None:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        conn.execute("DELETE FROM testimonials WHERE id = ?", (tid,))
        conn.commit()
    finally:
        conn.close()


def sqlite_admin_list_contact_messages() -> List[dict]:
    init_sqlite_db()
    conn = _get_sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

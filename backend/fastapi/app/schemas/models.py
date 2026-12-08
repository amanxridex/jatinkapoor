from datetime import date, datetime, time
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field, field_validator


ConsultationType = Literal["online_video", "phone", "in_person"]
BookingStatus = Literal["pending_payment", "confirmed", "completed", "cancelled", "expired"]
PaymentStatus = Literal["pending", "processing", "succeeded", "failed", "cancelled", "refunded", "partially_refunded"]


class ServiceOut(BaseModel):
    id: UUID
    slug: str
    category: str
    title: str
    short_description: str
    description: str
    target_audience: str
    problems_solved: List[str]
    duration_minutes: int
    allowed_durations: List[int]
    price_cents: int
    currency: str = "CAD"
    is_active: bool
    display_order: int


class ServiceCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=100)
    title: str = Field(..., min_length=2, max_length=150)
    short_description: str = Field(..., min_length=5, max_length=300)
    description: str = Field(..., min_length=10, max_length=3000)
    target_audience: str = Field(..., min_length=5, max_length=500)
    problems_solved: List[str] = Field(default_factory=list)
    duration_minutes: int = Field(..., ge=15, le=240)
    allowed_durations: List[int] = Field(default_factory=lambda: [30, 60, 90])
    price_cents: int = Field(..., ge=0)
    is_active: bool = True
    display_order: int = 0


class ServiceUpdate(BaseModel):
    category: Optional[str] = None
    title: Optional[str] = None
    short_description: Optional[str] = None
    description: Optional[str] = None
    target_audience: Optional[str] = None
    problems_solved: Optional[List[str]] = None
    duration_minutes: Optional[int] = None
    allowed_durations: Optional[List[int]] = None
    price_cents: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None
    display_order: Optional[int] = None


class AvailabilitySettingsOut(BaseModel):
    id: UUID
    consultant_timezone: str
    working_days: List[int]
    work_start_time: time
    work_end_time: time
    break_start_time: Optional[time] = None
    break_end_time: Optional[time] = None
    slot_interval_minutes: int
    buffer_minutes: int
    min_advance_hours: int
    max_advance_days: int
    available_durations: List[int]
    in_person_enabled: bool


class AvailabilitySettingsUpdate(BaseModel):
    consultant_timezone: str = "America/Toronto"
    working_days: List[int] = Field(..., min_length=1)
    work_start_time: time
    work_end_time: time
    break_start_time: Optional[time] = None
    break_end_time: Optional[time] = None
    slot_interval_minutes: int = Field(default=30, ge=15, le=60)
    buffer_minutes: int = Field(default=15, ge=0, le=120)
    min_advance_hours: int = Field(default=24, ge=0)
    max_advance_days: int = Field(default=60, ge=1, le=365)
    available_durations: List[int] = Field(default_factory=lambda: [30, 60, 90])
    in_person_enabled: bool = False


class TimeSlotOut(BaseModel):
    start_time_utc: datetime
    end_time_utc: datetime
    start_time_local: str
    end_time_local: str
    label: str
    available: bool = True


class DayAvailabilityOut(BaseModel):
    date: date
    consultant_timezone: str
    visitor_timezone: str
    in_person_enabled: bool
    is_available: bool
    reason_unavailable: Optional[str] = None
    slots: List[TimeSlotOut]


class MonthDaySummary(BaseModel):
    date: date
    has_slots: bool
    reason: Optional[str] = None


class BookingCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=6, max_length=40)
    country: str = Field(..., min_length=2, max_length=80)
    customer_timezone: str = Field(default="America/Toronto", max_length=80)
    service_id: UUID
    consultation_type: ConsultationType
    duration_minutes: int = Field(..., ge=15, le=240)
    start_time: datetime
    reason_for_help: str = Field(..., min_length=10, max_length=3000)
    main_problem: str = Field(..., min_length=3, max_length=1000)
    expected_outcome: str = Field(..., min_length=3, max_length=1000)
    additional_info: str = Field(default="", max_length=2000)
    preferred_communication: Literal["email", "phone", "video_call"] = "email"

    @field_validator("full_name", "country", "reason_for_help", "main_problem", "expected_outcome")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned


class BookingOut(BaseModel):
    id: UUID
    booking_reference: str
    customer_id: UUID
    service_id: UUID
    service_title: Optional[str] = None
    consultation_category: str
    consultation_type: ConsultationType
    duration_minutes: int
    start_time: datetime
    end_time: datetime
    customer_timezone: str
    consultant_timezone: str
    reason_for_help: str
    main_problem: str
    expected_outcome: str
    additional_info: str
    preferred_communication: str
    amount_cents: int
    currency: str
    status: BookingStatus
    payment_status: PaymentStatus
    reservation_expires_at: Optional[datetime] = None
    confirmed_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_country: Optional[str] = None
    created_at: datetime


class AdminBookingUpdate(BaseModel):
    status: Optional[BookingStatus] = None
    cancellation_reason: Optional[str] = None
    admin_notes: Optional[str] = None


class InternalPaymentStatusUpdate(BaseModel):
    payment_status: PaymentStatus
    booking_status: Optional[BookingStatus] = None
    stripe_checkout_session_id: Optional[str] = None
    stripe_payment_intent_id: Optional[str] = None
    stripe_charge_id: Optional[str] = None
    payment_method_type: Optional[str] = None
    last_webhook_event_id: Optional[str] = None
    failure_reason: Optional[str] = None
    refunded_amount_cents: Optional[int] = None


class ContactMessageCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(default="", max_length=40)
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=4000)


class FaqOut(BaseModel):
    id: UUID
    question: str
    answer: str
    category: str
    is_published: bool
    display_order: int


class FaqCreate(BaseModel):
    question: str = Field(..., min_length=5, max_length=500)
    answer: str = Field(..., min_length=5, max_length=3000)
    category: str = "General"
    is_published: bool = True
    display_order: int = 0


class TestimonialOut(BaseModel):
    id: UUID
    client_name: str
    client_role: str
    company: str
    quote: str
    rating: int
    is_placeholder: bool
    is_published: bool
    display_order: int


class TestimonialCreate(BaseModel):
    client_name: str = Field(..., min_length=2, max_length=120)
    client_role: str = Field(..., min_length=2, max_length=120)
    company: str = ""
    quote: str = Field(..., min_length=10, max_length=1500)
    rating: int = Field(default=5, ge=1, le=5)
    is_placeholder: bool = False
    is_published: bool = True
    display_order: int = 0


class UnavailableDateCreate(BaseModel):
    unavailable_date: date
    reason: str = "Unavailable"
    is_holiday: bool = False


class BlockedSlotCreate(BaseModel):
    start_time: datetime
    end_time: datetime
    reason: str = "Blocked by consultant"


class SiteSettingUpdate(BaseModel):
    setting_value: Dict[str, Any]

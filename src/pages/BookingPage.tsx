import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useSeo } from '../hooks/useSeo';
import { FALLBACK_SERVICES } from '../data/fallbackData';
import type {
  ConsultingService,
  ConsultationType,
  DayAvailability,
  MonthDaySummary,
  TimeSlot,
} from '../types';
import {
  COMMON_TIMEZONES,
  calculatePriceCents,
  detectVisitorTimezone,
  formatCAD,
  formatUtcInTimezone,
} from '../utils/format';

const BOOKING_MAJOR_SLUGS = new Set([
  'general-consultation',
  'cars-consultancy',
  'real-estate-consultancy',
]);

function filterBookingServices(list: ConsultingService[]): ConsultingService[] {
  const filtered = list.filter(
    (s) =>
      BOOKING_MAJOR_SLUGS.has(s.slug) ||
      ['general consultation', 'cars', 'real estate'].includes(s.category.toLowerCase())
  );
  return filtered.length > 0 ? filtered : list;
}

const INITIAL_BOOKING_SERVICES = filterBookingServices(FALLBACK_SERVICES);

export const BookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('service') || '';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [services, setServices] = useState<ConsultingService[]>(INITIAL_BOOKING_SERVICES);
  const [loadingServices, setLoadingServices] = useState(false);

  // Step 1: Service & Consultation Info
  const initialService =
    INITIAL_BOOKING_SERVICES.find((s) => s.id === preselectedServiceId) || INITIAL_BOOKING_SERVICES[0];
  const [selectedServiceId, setSelectedServiceId] = useState(initialService.id);
  const [duration, setDuration] = useState<number>(initialService.duration_minutes);
  const [consultationType, setConsultationType] = useState<ConsultationType>('online_video');

  // Step 2: Calendar & Timezone
  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1); // 1-12
  const [visitorTimezone, setVisitorTimezone] = useState<string>(detectVisitorTimezone);
  const [monthDays, setMonthDays] = useState<MonthDaySummary[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [dayAvailability, setDayAvailability] = useState<DayAvailability | null>(null);
  const [loadingDay, setLoadingDay] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Step 3: Personal Info & Reason for Help
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Canada');
  const [reasonForHelp, setReasonForHelp] = useState('');
  const [mainProblem, setMainProblem] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [preferredComm, setPreferredComm] = useState<'email' | 'phone' | 'video_call'>('email');

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useSeo({
    title: 'Book a Consultation | Jatin Kapoor Consulting',
    description:
      'Schedule a 1-on-1 online or phone consultation with Jatin Kapoor. Real-time timezone availability and secure CAD checkout.',
    canonicalPath: '/book',
  });

  useEffect(() => {
    api
      .getServices()
      .then((list) => {
        const filtered = filterBookingServices(list);
        if (filtered.length > 0) {
          setServices(filtered);
          const matched = filtered.find((s) => s.id === preselectedServiceId) || filtered[0];
          if (matched) {
            setSelectedServiceId(matched.id);
            setDuration(matched.duration_minutes);
          }
        }
      })
      .catch(() => {
        // Keep INITIAL_BOOKING_SERVICES so the three major consultation categories remain selectable
      })
      .finally(() => setLoadingServices(false));
  }, [preselectedServiceId]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || services[0] || null,
    [services, selectedServiceId]
  );

  const totalAmountCents = useMemo(() => {
    if (!selectedService) return 0;
    return calculatePriceCents(selectedService.price_cents, selectedService.duration_minutes, duration);
  }, [selectedService, duration]);

  // Load monthly availability whenever month/duration/timezone changes
  useEffect(() => {
    if (!selectedServiceId) return;
    setLoadingMonth(true);
    setAvailabilityError('');
    api
      .getMonthAvailability(calYear, calMonth, duration, visitorTimezone)
      .then((data) => {
        setMonthDays(data);
      })
      .catch((err) => {
        setMonthDays([]);
        setAvailabilityError(
          err?.message || 'Live calendar availability is currently unavailable. Please ensure FastAPI and Supabase are running.'
        );
      })
      .finally(() => setLoadingMonth(false));
  }, [calYear, calMonth, duration, visitorTimezone, selectedServiceId]);

  // Load day slots when a date is selected
  useEffect(() => {
    if (!selectedDate) {
      setDayAvailability(null);
      return;
    }
    setLoadingDay(true);
    setSelectedSlot(null);
    api
      .getDayAvailability(selectedDate, duration, visitorTimezone)
      .then((data) => {
        setDayAvailability(data);
        if (!data.in_person_enabled && consultationType === 'in_person') {
          setConsultationType('online_video');
        }
      })
      .catch((err) => setErrorMsg(err.message || 'Unable to load available time slots'))
      .finally(() => setLoadingDay(false));
  }, [selectedDate, duration, visitorTimezone]);

  const handlePrevMonth = () => {
    if (calMonth === 1) {
      setCalYear((y) => y - 1);
      setCalMonth(12);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 12) {
      setCalYear((y) => y + 1);
      setCalMonth(1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const firstWeekdayOffset = new Date(calYear, calMonth - 1, 1).getDay();
  const daysInMonthCount = new Date(calYear, calMonth, 0).getDate();
  const calendarGridDays: MonthDaySummary[] = useMemo(() => {
    if (monthDays.length === daysInMonthCount) return monthDays;
    const byDate = new Map(monthDays.map((d) => [d.date, d]));
    return Array.from({ length: daysInMonthCount }, (_, idx) => {
      const day = idx + 1;
      const iso = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return byDate.get(iso) || { date: iso, has_slots: false, reason: 'Unavailable' };
    });
  }, [monthDays, daysInMonthCount, calYear, calMonth]);
  const monthLabel = new Date(calYear, calMonth - 1, 1).toLocaleDateString('en-CA', {
    month: 'long',
    year: 'numeric',
  });

  const validateStep3 = () => {
    if (fullName.trim().length < 2) return 'Full Name is required.';
    if (!email.includes('@')) return 'A valid Email Address is required.';
    if (phone.trim().length < 6) return 'A valid Phone Number is required.';
    if (country.trim().length < 2) return 'Country is required.';
    if (reasonForHelp.trim().length < 10) {
      return 'Please complete "What would you like help with?" (at least 10 characters).';
    }
    if (mainProblem.trim().length < 3) return 'Please enter your main problem or challenge.';
    if (expectedOutcome.trim().length < 3) return 'Please enter your expected outcome.';
    return '';
  };

  const handleCheckout = async () => {
    if (!selectedService || !selectedSlot) return;
    setErrorMsg('');
    setSubmitting(true);

    try {
      // 1. Create temporary reservation in FastAPI / PostgreSQL
      const booking = await api.createBooking({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country: country.trim(),
        customer_timezone: visitorTimezone,
        service_id: selectedService.id,
        consultation_type: consultationType,
        duration_minutes: duration,
        start_time: selectedSlot.start_time_utc,
        reason_for_help: reasonForHelp.trim(),
        main_problem: mainProblem.trim(),
        expected_outcome: expectedOutcome.trim(),
        additional_info: additionalInfo.trim(),
        preferred_communication: preferredComm,
      });

      try {
        sessionStorage.setItem(`jk_booking_${booking.id}`, JSON.stringify(booking));
      } catch {
        // ignore storage quota errors
      }

      // 2. Create Stripe Checkout Session in CAD
      const checkout = await api.createCheckoutSession(booking.id, booking);
      if (checkout.url) {
        window.location.href = checkout.url;
      } else {
        throw new Error('Stripe Checkout URL was not returned');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Booking or payment initialization failed. Please try again.');
      setSubmitting(false);
    }
  };

  const inPersonAllowed = dayAvailability?.in_person_enabled ?? false;

  return (
    <>
      <section className="section section-navy section-sm">
        <div className="container">
          <span className="eyebrow">Online Consultation Booking</span>
          <h1 style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.6rem)', marginBottom: 8 }}>
            Schedule Your Session with Jatin Kapoor
          </h1>
          <p style={{ color: '#cbd5e1', margin: 0 }}>
            All prices are in Canadian Dollars (CAD). Appointments are confirmed upon secure Stripe payment.
          </p>
        </div>
      </section>

      <section className="section section-sm">
        <div className="container" style={{ maxWidth: 980 }}>
          {/* Progress Indicator */}
          <div className="stepper" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
            {[
              { num: 1, label: '1. Service & Type' },
              { num: 2, label: '2. Date & Time' },
              { num: 3, label: '3. Details & Reason' },
              { num: 4, label: '4. Review & Pay (CAD)' },
            ].map((s) => (
              <div
                key={s.num}
                className={`step-pill ${step === s.num ? 'active' : step > s.num ? 'done' : ''}`}
              >
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="card">
              <h2>Select Consultation Service</h2>
              {loadingServices ? (
                <div className="skeleton" style={{ height: 180, width: '100%' }} />
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="booking-category">Consultation Category</label>
                    <select
                      id="booking-category"
                      className="form-control"
                      value={selectedServiceId}
                      onChange={(e) => {
                        const svc = services.find((s) => s.id === e.target.value);
                        setSelectedServiceId(e.target.value);
                        if (svc) setDuration(svc.duration_minutes);
                      }}
                    >
                      {services.map((svc) => (
                        <option key={svc.id} value={svc.id}>
                          {svc.category} ({formatCAD(svc.price_cents)} CAD / {svc.duration_minutes} min)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedService && (
                    <div className="alert alert-info">
                      <strong>{selectedService.title}:</strong> {selectedService.short_description}
                    </div>
                  )}

                  <div className="grid grid-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="booking-duration">Consultation Duration</label>
                      <select
                        id="booking-duration"
                        className="form-control"
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                      >
                        {(selectedService?.allowed_durations || [30, 60, 90]).map((d) => (
                          <option key={d} value={d}>
                            {d} minutes — {selectedService ? formatCAD(calculatePriceCents(selectedService.price_cents, selectedService.duration_minutes, d)) : ''} CAD
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="booking-type">Consultation Type</label>
                      <select
                        id="booking-type"
                        className="form-control"
                        value={consultationType}
                        onChange={(e) => setConsultationType(e.target.value as ConsultationType)}
                      >
                        <option value="online_video">Online Video Consultation</option>
                        <option value="phone">Phone Consultation</option>
                        {inPersonAllowed && <option value="in_person">In-person Consultation</option>}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                    <div>
                      <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>Estimated Total: </span>
                      <strong style={{ fontSize: '1.2rem', color: 'var(--ink)' }}>
                        {formatCAD(totalAmountCents)} CAD
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!selectedService}
                      onClick={() => {
                        setErrorMsg('');
                        setStep(2);
                      }}
                    >
                      Continue to Date &amp; Time
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>Select Date &amp; Time</h2>
                  <span style={{ fontSize: '0.88rem', color: 'var(--slate-500)' }}>
                    Consultant Timezone: <strong>{dayAvailability?.consultant_timezone || 'America/Toronto'}</strong>
                  </span>
                </div>

                <div style={{ minWidth: 240 }}>
                  <label className="form-label" htmlFor="visitor-tz" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <img src="/icons/globe.svg" alt="" className="icon-inline" /> Your Timezone
                  </label>
                  <select
                    id="visitor-tz"
                    className="form-control"
                    value={visitorTimezone}
                    onChange={(e) => setVisitorTimezone(e.target.value)}
                  >
                    {!COMMON_TIMEZONES.includes(visitorTimezone) && (
                      <option value={visitorTimezone}>{visitorTimezone}</option>
                    )}
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-2" style={{ alignItems: 'start' }}>
                {/* Monthly Calendar */}
                <div className="calendar-box">
                  <div className="calendar-header">
                    <button type="button" className="btn btn-outline btn-sm" onClick={handlePrevMonth} aria-label="Previous month">
                      &larr;
                    </button>
                    <strong>{monthLabel}</strong>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleNextMonth} aria-label="Next month">
                      &rarr;
                    </button>
                  </div>

                  <div className="calendar-weekdays">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>

                  {availabilityError && (
                    <div className="alert alert-error" style={{ marginBottom: 14, fontSize: '0.86rem' }}>
                      {availabilityError}
                    </div>
                  )}

                  {loadingMonth ? (
                    <div className="skeleton" style={{ height: 220, width: '100%' }} />
                  ) : (
                    <div className="calendar-days">
                      {Array.from({ length: firstWeekdayOffset }).map((_, i) => (
                        <div key={`empty-${i}`} />
                      ))}
                      {calendarGridDays.map((dayInfo) => {
                        const dayNum = Number(dayInfo.date.split('-')[2]);
                        const isSelected = selectedDate === dayInfo.date;
                        return (
                          <button
                            key={dayInfo.date}
                            type="button"
                            disabled={!dayInfo.has_slots}
                            title={dayInfo.reason || 'Available'}
                            className={`calendar-day ${isSelected ? 'selected' : ''}`}
                            onClick={() => setSelectedDate(dayInfo.date)}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Available Time Slots */}
                <div className="calendar-box">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src="/icons/clock.svg" alt="" className="icon-inline" />
                    {selectedDate ? `Available Times on ${selectedDate}` : 'Select a date on the calendar'}
                  </h3>

                  {loadingDay ? (
                    <div className="slot-grid">
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="skeleton" style={{ height: 42 }} />
                      ))}
                    </div>
                  ) : !selectedDate ? (
                    <p style={{ color: 'var(--slate-500)' }}>Choose any highlighted date to view live open slots.</p>
                  ) : dayAvailability && dayAvailability.slots.length > 0 ? (
                    <div className="slot-grid">
                      {dayAvailability.slots.map((slot) => {
                        const active = selectedSlot?.start_time_utc === slot.start_time_utc;
                        return (
                          <button
                            key={slot.start_time_utc}
                            type="button"
                            className={`slot-btn ${active ? 'selected' : ''}`}
                            onClick={() => setSelectedSlot(slot)}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--slate-500)' }}>
                      {dayAvailability?.reason_unavailable || 'No open slots on this date.'}
                    </p>
                  )}

                  {selectedSlot && (
                    <div className="alert alert-success" style={{ marginTop: 18, marginBottom: 0 }}>
                      <strong>Selected:</strong> {formatUtcInTimezone(selectedSlot.start_time_utc, visitorTimezone)} ({duration} min)
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedSlot}
                  onClick={() => {
                    setErrorMsg('');
                    setStep(3);
                  }}
                >
                  Continue to Your Details
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="card">
              <h2>Personal Information &amp; Reason for Help</h2>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-name">Full Name *</label>
                  <input
                    id="bk-name"
                    className="form-control"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-email">Email Address *</label>
                  <input
                    id="bk-email"
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-phone">Phone Number *</label>
                  <input
                    id="bk-phone"
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-country">Country *</label>
                  <input
                    id="bk-country"
                    className="form-control"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="bk-reason">What would you like help with? *</label>
                <p className="form-helper">
                  Tell me about your current situation, your challenges, and what you would like to achieve during the consultation.
                </p>
                <textarea
                  id="bk-reason"
                  rows={4}
                  className="form-control"
                  value={reasonForHelp}
                  onChange={(e) => setReasonForHelp(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-problem">Main problem or challenge *</label>
                  <input
                    id="bk-problem"
                    className="form-control"
                    value={mainProblem}
                    onChange={(e) => setMainProblem(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-outcome">Expected outcome *</label>
                  <input
                    id="bk-outcome"
                    className="form-control"
                    value={expectedOutcome}
                    onChange={(e) => setExpectedOutcome(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-comm">Preferred communication method</label>
                  <select
                    id="bk-comm"
                    className="form-control"
                    value={preferredComm}
                    onChange={(e) => setPreferredComm(e.target.value as any)}
                  >
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="video_call">Video Call</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="bk-extra">Additional information (optional)</label>
                  <input
                    id="bk-extra"
                    className="form-control"
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const err = validateStep3();
                    if (err) {
                      setErrorMsg(err);
                      return;
                    }
                    setErrorMsg('');
                    setStep(4);
                  }}
                >
                  Review &amp; Proceed to Payment
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && selectedService && selectedSlot && (
            <div className="card">
              <h2>Review &amp; Secure CAD Checkout</h2>
              <div className="grid grid-2" style={{ marginBottom: 24 }}>
                <div className="card" style={{ background: 'var(--slate-50)' }}>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Consultation Summary</h3>
                  <p style={{ margin: '6px 0' }}><strong>Service:</strong> {selectedService.title}</p>
                  <p style={{ margin: '6px 0' }}><strong>Type:</strong> {consultationType.replace('_', ' ')}</p>
                  <p style={{ margin: '6px 0' }}><strong>Duration:</strong> {duration} minutes</p>
                  <p style={{ margin: '6px 0' }}>
                    <strong>Date &amp; Time:</strong> {formatUtcInTimezone(selectedSlot.start_time_utc, visitorTimezone)}
                  </p>
                  <p style={{ margin: '12px 0 0', fontSize: '1.15rem', color: 'var(--ink)' }}>
                    <strong>Total Due: {formatCAD(totalAmountCents)} CAD</strong>
                  </p>
                </div>

                <div className="card" style={{ background: 'var(--slate-50)' }}>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Client &amp; Topic</h3>
                  <p style={{ margin: '6px 0' }}><strong>Name:</strong> {fullName}</p>
                  <p style={{ margin: '6px 0' }}><strong>Email:</strong> {email}</p>
                  <p style={{ margin: '6px 0' }}><strong>Phone:</strong> {phone}</p>
                  <p style={{ margin: '6px 0' }}><strong>Main Challenge:</strong> {mainProblem}</p>
                  <p style={{ margin: '6px 0' }}><strong>Expected Outcome:</strong> {expectedOutcome}</p>
                </div>
              </div>

              <div className="alert alert-info" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src="/icons/shield.svg" alt="" className="icon-inline" />
                <span>
                  You will be redirected to Stripe Checkout to pay securely in Canadian Dollars (CAD). Your slot is held
                  temporarily during checkout and confirmed upon webhook verification.
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
                <button type="button" className="btn btn-outline" disabled={submitting} onClick={() => setStep(3)}>
                  Back
                </button>
                <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleCheckout}>
                  <img src="/icons/payment.svg" alt="" className="icon-inline" style={{ filter: 'brightness(0) invert(1)' }} />
                  {submitting ? 'Redirecting to Stripe Checkout...' : `Pay ${formatCAD(totalAmountCents)} CAD`}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

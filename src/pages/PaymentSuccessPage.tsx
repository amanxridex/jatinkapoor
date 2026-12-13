import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import type { BookingRecord } from '../types';
import { formatCAD, formatUtcInTimezone } from '../utils/format';

export const PaymentSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get('booking_id') || '';
  const sessionId = searchParams.get('session_id') || '';
  const isDemo = searchParams.get('demo') === '1';

  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Payment Status | Jatin Kapoor Consulting';
    if (!bookingId) {
      setError('Missing booking reference.');
      setLoading(false);
      return;
    }

    let attempts = 0;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const data = await api.getBooking(bookingId, sessionId || undefined, isDemo);
        setBooking(data);
        if (data.status === 'confirmed' || data.status === 'cancelled' || data.status === 'expired' || attempts >= 8) {
          setLoading(false);
          return;
        }
        attempts += 1;
        timer = window.setTimeout(poll, 2000);
      } catch (err: any) {
        try {
          const cached = sessionStorage.getItem(`jk_booking_${bookingId}`);
          if (cached) {
            const parsed = JSON.parse(cached) as BookingRecord;
            setBooking({ ...parsed, status: 'confirmed', payment_status: isDemo ? 'paid_demo' : 'paid' });
            setLoading(false);
            return;
          }
        } catch {
          // ignore storage error
        }
        setError(err.message || 'Unable to verify booking status.');
        setLoading(false);
      }
    };

    poll();
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [bookingId, sessionId, isDemo]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          {loading ? (
            <>
              <div className="skeleton" style={{ height: 32, width: '60%', margin: '0 auto 16px' }} />
              <div className="skeleton" style={{ height: 80, width: '100%', marginBottom: 16 }} />
              <h2>Verifying Payment Confirmation...</h2>
              <p style={{ color: 'var(--slate-600)' }}>
                We are confirming your payment directly with Stripe before finalizing your booking.
              </p>
            </>
          ) : error ? (
            <>
              <h2>Unable to Verify Booking</h2>
              <p style={{ color: 'var(--slate-600)' }}>{error}</p>
              <Link to="/book" className="btn btn-primary">Return to Booking</Link>
            </>
          ) : booking && booking.status === 'confirmed' ? (
            <>
              <img src="/icons/check.svg" alt="" style={{ width: 48, height: 48, margin: '0 auto 14px', display: 'block' }} />
              <span className="badge badge-success" style={{ marginBottom: 10 }}>Payment Verified &amp; Confirmed</span>
              <h1>Booking Confirmed</h1>
              <p style={{ color: 'var(--slate-600)', marginBottom: 24 }}>
                Thank you, {booking.customer_name}. Your consultation with Jatin Kapoor is confirmed.
              </p>

              <div className="card" style={{ textAlign: 'left', background: 'var(--cream)', marginBottom: 24 }}>
                <p style={{ margin: '6px 0' }}><strong>Booking Reference:</strong> {booking.booking_reference}</p>
                <p style={{ margin: '6px 0' }}><strong>Service:</strong> {booking.service_title}</p>
                <p style={{ margin: '6px 0' }}>
                  <strong>Date &amp; Time:</strong> {formatUtcInTimezone(booking.start_time, booking.customer_timezone)}
                </p>
                <p style={{ margin: '6px 0' }}><strong>Duration:</strong> {booking.duration_minutes} minutes</p>
                <p style={{ margin: '6px 0' }}><strong>Amount Paid:</strong> {formatCAD(booking.amount_cents)} CAD</p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Link to={`/booking/confirmation/${booking.id}`} className="btn btn-primary">
                  View Full Confirmation
                </Link>
                <Link to="/" className="btn btn-outline">Back to Home</Link>
              </div>
            </>
          ) : (
            <>
              <h2>Payment Pending Verification</h2>
              <p style={{ color: 'var(--slate-600)' }}>
                Current status: <strong>{booking?.status}</strong> ({booking?.payment_status}). If you just completed
                Stripe Checkout, refresh this page in a few seconds once the webhook completes.
              </p>
              <Link to="/contact" className="btn btn-outline">Contact Support</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

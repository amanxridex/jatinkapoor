import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import type { BookingRecord } from '../types';
import { formatCAD, formatUtcInTimezone } from '../utils/format';

export const BookingConfirmationPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Booking Confirmation | Jatin Kapoor Consulting';
    if (!bookingId) return;
    api
      .getBooking(bookingId)
      .then(setBooking)
      .catch((err) => setError(err.message || 'Booking not found'))
      .finally(() => setLoading(false));
  }, [bookingId]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 720 }}>
        {loading ? (
          <div className="card">
            <div className="skeleton" style={{ height: 28, width: '45%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 180, width: '100%' }} />
          </div>
        ) : error || !booking ? (
          <div className="card">
            <h2>Confirmation Unavailable</h2>
            <p>{error || 'Booking record could not be loaded.'}</p>
            <Link to="/" className="btn btn-primary">Go Home</Link>
          </div>
        ) : (
          <div className="card" style={{ padding: 36 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
              <img src="/icons/check.svg" alt="" style={{ width: 36, height: 36 }} />
              <div>
                <span className="badge badge-gold">{booking.booking_reference}</span>
                <h1 style={{ fontSize: '1.9rem', margin: '4px 0 0' }}>Consultation Confirmation</h1>
              </div>
            </div>

            <div className="grid grid-2" style={{ marginTop: 20 }}>
              <div>
                <p><strong>Service:</strong> {booking.service_title}</p>
                <p><strong>Category:</strong> {booking.consultation_category}</p>
                <p><strong>Type:</strong> {booking.consultation_type.replace('_', ' ')}</p>
                <p><strong>Duration:</strong> {booking.duration_minutes} minutes</p>
              </div>
              <div>
                <p><strong>Status:</strong> {booking.status}</p>
                <p><strong>Payment Status:</strong> {booking.payment_status}</p>
                <p><strong>Amount:</strong> {formatCAD(booking.amount_cents)} CAD</p>
                <p><strong>Your Time:</strong> {formatUtcInTimezone(booking.start_time, booking.customer_timezone)}</p>
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-primary">Back to Home</Link>
              <Link to="/services" className="btn btn-outline">Explore Services</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

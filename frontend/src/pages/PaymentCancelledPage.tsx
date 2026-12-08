import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

export const PaymentCancelledPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get('booking_id');

  useEffect(() => {
    document.title = 'Payment Cancelled | Jatin Kapoor Consulting';
  }, []);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 620 }}>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h1>Payment Cancelled</h1>
          <p style={{ color: 'var(--slate-600)', marginBottom: 24 }}>
            Your Stripe Checkout session was cancelled and no charge was made. Any temporary slot reservation will
            expire automatically if not completed.
          </p>
          {bookingId && (
            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 20 }}>
              Reservation ID: {bookingId}
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/book" className="btn btn-primary">Book Again</Link>
            <Link to="/" className="btn btn-outline">Return Home</Link>
          </div>
        </div>
      </div>
    </section>
  );
};

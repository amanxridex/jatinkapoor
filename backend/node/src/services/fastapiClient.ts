import { env } from '../config/env';

export interface InternalBooking {
  id: string;
  booking_reference: string;
  customer_id: string;
  service_id: string;
  service_title: string;
  consultation_category: string;
  consultation_type: string;
  duration_minutes: number;
  start_time: string;
  end_time: string;
  customer_timezone: string;
  consultant_timezone: string;
  reason_for_help: string;
  amount_cents: number;
  currency: string;
  status: string;
  payment_status: string;
  customer_name: string;
  customer_email: string;
}

export async function fetchInternalBooking(bookingId: string): Promise<InternalBooking> {
  const res = await fetch(`${env.fastapiBaseUrl}/api/internal/bookings/${encodeURIComponent(bookingId)}`, {
    headers: {
      'X-Internal-Secret': env.internalServiceSecret,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`FastAPI booking fetch failed (${res.status}): ${text}`);
  }
  return res.json() as Promise<InternalBooking>;
}

export async function notifyBookingPaymentStatus(
  bookingId: string,
  payload: {
    payment_status: string;
    booking_status?: string;
    stripe_checkout_session_id?: string;
    stripe_payment_intent_id?: string;
    stripe_charge_id?: string;
    payment_method_type?: string;
    last_webhook_event_id?: string;
    failure_reason?: string;
    refunded_amount_cents?: number;
  }
): Promise<void> {
  const res = await fetch(
    `${env.fastapiBaseUrl}/api/internal/bookings/${encodeURIComponent(bookingId)}/payment-status`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Secret': env.internalServiceSecret,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`FastAPI payment status update failed (${res.status}): ${text}`);
  }
}

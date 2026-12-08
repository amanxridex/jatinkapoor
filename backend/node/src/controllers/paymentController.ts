import { Request, Response } from 'express';
import { env } from '../config/env';
import {
  sendBookingCreatedEmail,
  sendContactNotificationEmail,
} from '../services/emailService';
import { fetchInternalBooking, notifyBookingPaymentStatus } from '../services/fastapiClient';
import { getStripeClient } from '../services/stripeService';

export async function createCheckoutSession(req: Request, res: Response): Promise<void> {
  try {
    const { booking_id } = req.body as { booking_id?: string };
    if (!booking_id) {
      res.status(400).json({ error: 'booking_id is required' });
      return;
    }

    const booking = await fetchInternalBooking(booking_id);

    if (booking.status === 'confirmed' || booking.payment_status === 'succeeded') {
      res.status(409).json({ error: 'This booking has already been paid and confirmed.' });
      return;
    }
    if (booking.status === 'cancelled' || booking.status === 'expired') {
      res.status(400).json({ error: `Cannot pay for a ${booking.status} booking. Please create a new booking.` });
      return;
    }

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: booking.customer_email,
      line_items: [
        {
          price_data: {
            currency: env.defaultCurrency, // 'cad'
            unit_amount: booking.amount_cents,
            product_data: {
              name: `${booking.service_title} — Jatin Kapoor Consulting`,
              description: `${booking.duration_minutes} min ${booking.consultation_type.replace('_', ' ')} (${booking.booking_reference})`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        booking_id: booking.id,
        booking_reference: booking.booking_reference,
      },
      success_url: `${env.frontendUrl}/payment/success?booking_id=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.frontendUrl}/payment/cancelled?booking_id=${booking.id}`,
    });

    await notifyBookingPaymentStatus(booking.id, {
      payment_status: 'processing',
      booking_status: 'pending_payment',
      stripe_checkout_session_id: session.id,
    });

    sendBookingCreatedEmail({
      bookingReference: booking.booking_reference,
      customerName: booking.customer_name,
      customerEmail: booking.customer_email,
      serviceTitle: booking.service_title,
      consultationType: booking.consultation_type,
      startTimeIso: booking.start_time,
      customerTimezone: booking.customer_timezone,
      durationMinutes: booking.duration_minutes,
      amountCents: booking.amount_cents,
    }).catch((err) => console.warn('Email notification skipped/failed:', err.message));

    res.status(200).json({
      sessionId: session.id,
      url: session.url,
      currency: 'CAD',
      amount_cents: booking.amount_cents,
    });
  } catch (err: any) {
    console.error('createCheckoutSession error:', err);
    res.status(500).json({ error: err.message || 'Failed to create Stripe checkout session' });
  }
}

export async function getPaymentDetails(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.payment_id;
    const payment_id = Array.isArray(rawId) ? rawId[0] : rawId;
    const stripe = getStripeClient();

    if (payment_id.startsWith('cs_')) {
      const session = await stripe.checkout.sessions.retrieve(payment_id);
      res.json({
        id: session.id,
        status: session.payment_status,
        amount_cents: session.amount_total,
        currency: (session.currency || 'cad').toUpperCase(),
        booking_id: session.metadata?.booking_id,
        booking_reference: session.metadata?.booking_reference,
      });
      return;
    }

    const intent = await stripe.paymentIntents.retrieve(payment_id);
    res.json({
      id: intent.id,
      status: intent.status,
      amount_cents: intent.amount,
      currency: (intent.currency || 'cad').toUpperCase(),
      booking_id: intent.metadata?.booking_id,
    });
  } catch (err: any) {
    res.status(404).json({ error: err.message || 'Payment record not found' });
  }
}

export async function createRefund(req: Request, res: Response): Promise<void> {
  try {
    const { payment_intent_id, amount_cents, reason } = req.body as {
      payment_intent_id?: string;
      amount_cents?: number;
      reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer';
    };

    if (!payment_intent_id) {
      res.status(400).json({ error: 'payment_intent_id is required' });
      return;
    }

    const stripe = getStripeClient();
    const refund = await stripe.refunds.create({
      payment_intent: payment_intent_id,
      ...(amount_cents ? { amount: amount_cents } : {}),
      reason: reason || 'requested_by_customer',
    });

    res.json({
      refund_id: refund.id,
      status: refund.status,
      amount_cents: refund.amount,
      currency: (refund.currency || 'cad').toUpperCase(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Refund failed' });
  }
}

export async function handleContactNotification(req: Request, res: Response): Promise<void> {
  try {
    const { fullName, email, phone, subject, message } = req.body;
    if (!fullName || !email || !subject || !message) {
      res.status(400).json({ error: 'Missing required contact notification fields' });
      return;
    }
    const result = await sendContactNotificationEmail({ fullName, email, phone, subject, message });
    res.json({ ok: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to send notification' });
  }
}

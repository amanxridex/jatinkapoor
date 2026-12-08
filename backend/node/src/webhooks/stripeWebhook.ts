import { Request, Response } from 'express';
import Stripe from 'stripe';
import { env } from '../config/env';
import {
  sendBookingCancellationEmail,
  sendPaymentSuccessAndConfirmationEmail,
} from '../services/emailService';
import { fetchInternalBooking, notifyBookingPaymentStatus } from '../services/fastapiClient';
import { getStripeClient } from '../services/stripeService';

export async function handleStripeWebhook(req: Request, res: Response): Promise<void> {
  const sig = req.headers['stripe-signature'];
  if (!sig || typeof sig !== 'string') {
    res.status(400).json({ error: 'Missing stripe-signature header' });
    return;
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(req.body, sig, env.stripeWebhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    res.status(400).json({ error: `Webhook Error: ${err.message}` });
    return;
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.booking_id;
        if (bookingId && session.payment_status === 'paid') {
          await notifyBookingPaymentStatus(bookingId, {
            payment_status: 'succeeded',
            booking_status: 'confirmed',
            stripe_checkout_session_id: session.id,
            stripe_payment_intent_id:
              typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
            payment_method_type: session.payment_method_types?.[0] || 'card',
            last_webhook_event_id: event.id,
          });

          const booking = await fetchInternalBooking(bookingId);
          sendPaymentSuccessAndConfirmationEmail({
            bookingReference: booking.booking_reference,
            customerName: booking.customer_name,
            customerEmail: booking.customer_email,
            serviceTitle: booking.service_title,
            consultationType: booking.consultation_type,
            startTimeIso: booking.start_time,
            customerTimezone: booking.customer_timezone,
            durationMinutes: booking.duration_minutes,
            amountCents: booking.amount_cents,
            reasonForHelp: booking.reason_for_help,
          }).catch((e) => console.warn('Confirmation email error:', e.message));
        }
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.booking_id;
        if (bookingId) {
          await notifyBookingPaymentStatus(bookingId, {
            payment_status: 'cancelled',
            booking_status: 'expired',
            stripe_checkout_session_id: session.id,
            last_webhook_event_id: event.id,
            failure_reason: 'Stripe checkout session expired',
          });
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const intent = event.data.object as Stripe.PaymentIntent;
        const bookingId = intent.metadata?.booking_id;
        if (bookingId) {
          await notifyBookingPaymentStatus(bookingId, {
            payment_status: 'failed',
            stripe_payment_intent_id: intent.id,
            last_webhook_event_id: event.id,
            failure_reason: intent.last_payment_error?.message || 'Payment failed',
          });
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const bookingId = charge.metadata?.booking_id;
        if (bookingId) {
          const isFullRefund = charge.amount_refunded >= charge.amount;
          await notifyBookingPaymentStatus(bookingId, {
            payment_status: isFullRefund ? 'refunded' : 'partially_refunded',
            booking_status: isFullRefund ? 'cancelled' : undefined,
            stripe_charge_id: charge.id,
            refunded_amount_cents: charge.amount_refunded,
            last_webhook_event_id: event.id,
          });
          if (isFullRefund) {
            const booking = await fetchInternalBooking(bookingId);
            sendBookingCancellationEmail(
              {
                bookingReference: booking.booking_reference,
                customerName: booking.customer_name,
                customerEmail: booking.customer_email,
                serviceTitle: booking.service_title,
                consultationType: booking.consultation_type,
                startTimeIso: booking.start_time,
                customerTimezone: booking.customer_timezone,
                durationMinutes: booking.duration_minutes,
                amountCents: booking.amount_cents,
              },
              'Full refund processed.'
            ).catch((e) => console.warn('Refund email error:', e.message));
          }
        }
        break;
      }

      default:
        break;
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    console.error('Error processing webhook event:', err);
    res.status(500).json({ error: 'Webhook processing error' });
  }
}

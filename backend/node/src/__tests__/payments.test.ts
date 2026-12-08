import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import * as fastapiClient from '../services/fastapiClient';
import { setStripeClientForTest } from '../services/stripeService';

const app = createApp();

describe('Node.js Payment & Webhook Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setStripeClientForTest(null);
  });

  it('returns health status with CAD currency', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe('CAD');
  });

  it('creates a Stripe Checkout session in CAD using authoritative FastAPI amount', async () => {
    vi.spyOn(fastapiClient, 'fetchInternalBooking').mockResolvedValue({
      id: 'bk-123',
      booking_reference: 'JK-20261201-ABC123',
      customer_id: 'cust-1',
      service_id: 'svc-1',
      service_title: 'Strategy Consulting',
      consultation_category: 'Strategy Consulting',
      consultation_type: 'online_video',
      duration_minutes: 60,
      start_time: '2026-12-10T15:00:00Z',
      end_time: '2026-12-10T16:00:00Z',
      customer_timezone: 'America/Toronto',
      consultant_timezone: 'America/Toronto',
      reason_for_help: 'Need strategic roadmap clarity',
      amount_cents: 20000,
      currency: 'CAD',
      status: 'pending_payment',
      payment_status: 'pending',
      customer_name: 'Alex Smith',
      customer_email: 'alex@example.com',
    });

    const notifySpy = vi.spyOn(fastapiClient, 'notifyBookingPaymentStatus').mockResolvedValue();

    const mockStripe = {
      checkout: {
        sessions: {
          create: vi.fn().mockResolvedValue({
            id: 'cs_test_123',
            url: 'https://checkout.stripe.com/c/pay/cs_test_123',
          }),
        },
      },
    } as any;
    setStripeClientForTest(mockStripe);

    const res = await request(app)
      .post('/api/payments/create-checkout-session')
      .send({ booking_id: 'bk-123' });

    expect(res.status).toBe(200);
    expect(res.body.sessionId).toBe('cs_test_123');
    expect(res.body.currency).toBe('CAD');
    expect(res.body.amount_cents).toBe(20000);
    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'payment',
        line_items: expect.arrayContaining([
          expect.objectContaining({
            price_data: expect.objectContaining({
              currency: 'cad',
              unit_amount: 20000,
            }),
          }),
        ]),
      })
    );
    expect(notifySpy).toHaveBeenCalledWith(
      'bk-123',
      expect.objectContaining({ payment_status: 'processing', stripe_checkout_session_id: 'cs_test_123' })
    );
  });

  it('prevents duplicate payment if booking is already confirmed', async () => {
    vi.spyOn(fastapiClient, 'fetchInternalBooking').mockResolvedValue({
      id: 'bk-paid',
      status: 'confirmed',
      payment_status: 'succeeded',
    } as any);

    const res = await request(app)
      .post('/api/payments/create-checkout-session')
      .send({ booking_id: 'bk-paid' });

    expect(res.status).toBe(409);
  });

  it('rejects webhook without stripe-signature header', async () => {
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(Buffer.from(JSON.stringify({ id: 'evt_1' })));

    expect(res.status).toBe(400);
  });

  it('verifies webhook signature and confirms booking on checkout.session.completed', async () => {
    const notifySpy = vi.spyOn(fastapiClient, 'notifyBookingPaymentStatus').mockResolvedValue();
    vi.spyOn(fastapiClient, 'fetchInternalBooking').mockResolvedValue({
      id: 'bk-123',
      booking_reference: 'JK-20261201-ABC123',
      service_title: 'Strategy Consulting',
      consultation_type: 'online_video',
      start_time: '2026-12-10T15:00:00Z',
      customer_timezone: 'America/Toronto',
      duration_minutes: 60,
      amount_cents: 20000,
      customer_name: 'Alex Smith',
      customer_email: 'alex@example.com',
      reason_for_help: 'Need clarity',
    } as any);

    const mockStripe = {
      webhooks: {
        constructEvent: vi.fn().mockReturnValue({
          id: 'evt_test_completed',
          type: 'checkout.session.completed',
          data: {
            object: {
              id: 'cs_test_123',
              payment_status: 'paid',
              payment_intent: 'pi_test_123',
              payment_method_types: ['card'],
              metadata: { booking_id: 'bk-123' },
            },
          },
        }),
      },
    } as any;
    setStripeClientForTest(mockStripe);

    const res = await request(app)
      .post('/api/payments/webhook')
      .set('stripe-signature', 't=123,v1=valid')
      .set('Content-Type', 'application/json')
      .send(Buffer.from('{}'));

    expect(res.status).toBe(200);
    expect(notifySpy).toHaveBeenCalledWith(
      'bk-123',
      expect.objectContaining({
        payment_status: 'succeeded',
        booking_status: 'confirmed',
        stripe_checkout_session_id: 'cs_test_123',
      })
    );
  });
});

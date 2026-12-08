import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import paymentRoutes from './routes/paymentRoutes';
import { handleStripeWebhook } from './webhooks/stripeWebhook';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );

  // Stripe webhook MUST receive raw body for signature verification
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'node-payment-service', currency: 'CAD' });
  });

  app.use('/api', paymentRoutes);

  return app;
}

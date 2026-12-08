import Stripe from 'stripe';
import { env } from '../config/env';

let stripeInstance: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (stripeInstance) {
    return stripeInstance;
  }
  if (!env.stripeSecretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  stripeInstance = new Stripe(env.stripeSecretKey);
  return stripeInstance;
}

export function setStripeClientForTest(client: Stripe | null): void {
  stripeInstance = client;
}

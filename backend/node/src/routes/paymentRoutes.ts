import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createCheckoutSession,
  createRefund,
  getPaymentDetails,
  handleContactNotification,
} from '../controllers/paymentController';

const router = Router();

const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/payments/create-checkout-session', paymentLimiter, createCheckoutSession);
router.get('/payments/:payment_id', getPaymentDetails);
router.post('/payments/refund', createRefund);
router.post('/notifications/contact', paymentLimiter, handleContactNotification);

export default router;

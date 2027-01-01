import { Router } from 'express';
import { z } from 'zod';
import { cancel, confirmPayment, getPro, showReport, startTrial, subscribe } from '../controllers/pro.controller.js';
import { requireAuth, requirePro } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { limiter } from './auth.routes.js';

const subscribeSchema = z.object({ cycle: z.enum(['MONTHLY', 'YEARLY'], 'Choose monthly or yearly') });
const confirmSchema = z.object({
  paymentId: z.string().min(1).max(100),
  subscriptionId: z.string().min(1).max(100),
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});

export const proRouter = Router();
proRouter.use(requireAuth);
proRouter.get('/', getPro);
proRouter.post('/trial', startTrial);
proRouter.post('/subscribe', limiter, validateBody(subscribeSchema), subscribe);
proRouter.post('/confirm', limiter, validateBody(confirmSchema), confirmPayment);
proRouter.post('/cancel', limiter, cancel);
proRouter.get('/report', requirePro, showReport); // only for Pro

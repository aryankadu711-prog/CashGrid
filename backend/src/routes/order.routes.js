import { Router } from 'express';
import { z } from 'zod';
import { getHoldings, getOrders, placeOrder } from '../controllers/order.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { EXCHANGES } from '../services/exchange.service.js';

const orderSchema = z.object({
  symbol: z.string('Choose a stock').trim().toUpperCase().min(1, 'Choose a stock'),
  exchange: z.enum(EXCHANGES, 'Choose NSE or BSE'),
  side: z.enum(['BUY', 'SELL'], 'Choose buy or sell'),
  quantity: z
    .number('Enter a whole number')
    .int('Enter a whole number')
    .min(1, 'Enter 1 or more')
    .max(100_000, 'Enter 1,00,000 or fewer'),
});

export const orderRouter = Router();
orderRouter.use(requireAuth);
orderRouter.get('/', getOrders);
orderRouter.post('/', validateBody(orderSchema), placeOrder);

export const holdingRouter = Router();
holdingRouter.get('/', requireAuth, getHoldings);

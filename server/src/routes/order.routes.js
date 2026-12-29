import { Router } from 'express';
import { z } from 'zod';
import { getHoldings, getOrders, placeOrder } from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const orderSchema = z.object({
  symbol: z.string('Choose a stock').trim().toUpperCase().min(1, 'Choose a stock'),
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

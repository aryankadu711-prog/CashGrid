import { Router } from 'express';
import { z } from 'zod';
import { getHoldings, getOrders, placeOrder } from '../controllers/order.controller.js';
import {
  cancelWaitingOrder,
  getWaitingOrders,
  placeWaitingOrder,
} from '../controllers/waitingOrder.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { EXCHANGES } from '../services/exchange.service.js';

// A price in paise.
export const priceSchema = z
  .number('Enter a price')
  .int('Use at most 2 decimals')
  .min(1, 'Enter a price above 0')
  .max(1_00_00_00_000, 'Enter a lower price'); // ₹1 crore in paise

export const orderSchema = z.object({
  symbol: z.string('Choose a stock').trim().toUpperCase().min(1, 'Choose a stock'),
  exchange: z.enum(EXCHANGES, 'Choose NSE or BSE'),
  side: z.enum(['BUY', 'SELL'], 'Choose buy or sell'),
  quantity: z
    .number('Enter a whole number')
    .int('Enter a whole number')
    .min(1, 'Enter 1 or more')
    .max(100_000, 'Enter 1,00,000 or fewer'),
  // Only for buying: sell by itself at these prices later.
  stopPaise: priceSchema.optional(),
  targetPaise: priceSchema.optional(),
});

const waitingOrderSchema = orderSchema.extend({
  kind: z.enum(['LIMIT', 'STOP'], 'Choose limit or stop-loss'),
  pricePaise: priceSchema,
});

export const orderRouter = Router();
orderRouter.use(requireAuth);
orderRouter.get('/', getOrders);
orderRouter.post('/', validateBody(orderSchema), placeOrder);
orderRouter.get('/waiting', getWaitingOrders);
orderRouter.post('/waiting', validateBody(waitingOrderSchema), placeWaitingOrder);
orderRouter.delete('/waiting/:id', cancelWaitingOrder);

export const holdingRouter = Router();
holdingRouter.get('/', requireAuth, getHoldings);

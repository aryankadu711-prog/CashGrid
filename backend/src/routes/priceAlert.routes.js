import { Router } from 'express';
import { addAlert, deleteAlert, getAlerts, markSeen } from '../controllers/priceAlert.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { orderSchema, priceSchema } from './order.routes.js';

// The same rules as for an order, for the stock, the exchange and the price.
const alertSchema = orderSchema.pick({ symbol: true, exchange: true }).extend({ pricePaise: priceSchema });

export const priceAlertRouter = Router();
priceAlertRouter.use(requireAuth);
priceAlertRouter.get('/', getAlerts);
priceAlertRouter.post('/', validateBody(alertSchema), addAlert);
priceAlertRouter.post('/seen', markSeen);
priceAlertRouter.delete('/:id', deleteAlert);

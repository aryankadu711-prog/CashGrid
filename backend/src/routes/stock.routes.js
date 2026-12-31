import { Router } from 'express';
import { getCandles, getHistory, getStocks, getTrends } from '../controllers/stock.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

export const stockRouter = Router();

stockRouter.use(requireAuth);
stockRouter.get('/', getStocks);
stockRouter.get('/trends', getTrends);
stockRouter.get('/:symbol/history', getHistory);
stockRouter.get('/:symbol/candles', getCandles);

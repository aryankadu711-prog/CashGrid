import { Router } from 'express';
import { getHistory, getStocks } from '../controllers/stock.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const stockRouter = Router();

stockRouter.use(requireAuth);
stockRouter.get('/', getStocks);
stockRouter.get('/:symbol/history', getHistory);

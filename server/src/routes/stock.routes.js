import { Router } from 'express';
import { getStocks } from '../controllers/stock.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const stockRouter = Router();

stockRouter.get('/', requireAuth, getStocks);

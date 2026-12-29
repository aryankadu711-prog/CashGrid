import { Router } from 'express';
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} from '../controllers/watchlist.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

export const watchlistRouter = Router();

watchlistRouter.use(requireAuth); // protects every route below
watchlistRouter.get('/', getWatchlist);
watchlistRouter.put('/:symbol', addToWatchlist);
watchlistRouter.delete('/:symbol', removeFromWatchlist);

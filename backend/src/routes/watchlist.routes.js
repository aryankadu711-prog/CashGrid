import { Router } from 'express';
import { z } from 'zod';
import {
  addToWatchlist,
  getWatchlists,
  removeFromWatchlist,
  renameWatchlist,
} from '../controllers/watchlist.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const nameSchema = z.object({
  name: z.string('Enter a name').trim().min(1, 'Enter a name').max(20, 'Use 20 characters or fewer'),
});

export const watchlistRouter = Router();

watchlistRouter.use(requireAuth); // protects every route below
watchlistRouter.get('/', getWatchlists);
watchlistRouter.patch('/:number', validateBody(nameSchema), renameWatchlist); // number is 1 to 5
// Here number can also be 'all'.
watchlistRouter.put('/:number/:symbol', addToWatchlist);
watchlistRouter.delete('/:number/:symbol', removeFromWatchlist);

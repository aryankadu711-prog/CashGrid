import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { askHarshad } from '../controllers/chat.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const chatSchema = z.object({
  message: z.string('Type a question').trim().min(1, 'Type a question').max(300, 'Use 300 characters or fewer'),
  symbol: z.string().max(20).nullish(), // the stock of the last answer
});

// Each answer can read a lot from the database, so nobody may ask without end.
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: 'That was a lot of questions! Give me a minute, please.' },
  skip: () => env.isTest,
});

export const chatRouter = Router();
chatRouter.post('/', requireAuth, limiter, validateBody(chatSchema), askHarshad);

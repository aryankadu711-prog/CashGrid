import { Router } from 'express';
import { z } from 'zod';
import {
  changeName,
  changePassword,
  getAccount,
  getTradebook,
  startAgain,
} from '../controllers/account.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { limiter, nameRule, passwordRule } from './auth.routes.js';

const nameSchema = z.object({ name: nameRule });
const passwordSchema = z.object({
  currentPassword: z.string('Enter your current password').min(1, 'Enter your current password'),
  newPassword: passwordRule,
});

export const accountRouter = Router();
accountRouter.use(requireAuth);
accountRouter.get('/', getAccount);
accountRouter.patch('/', validateBody(nameSchema), changeName);
accountRouter.post('/password', limiter, validateBody(passwordSchema), changePassword);
accountRouter.post('/start-again', startAgain);
accountRouter.get('/tradebook', getTradebook);

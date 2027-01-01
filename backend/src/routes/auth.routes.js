import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getMe, logIn, logOut, signUp } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const email = z.string('Enter your email').trim().toLowerCase().pipe(z.email('Enter a valid email'));

// The Account page uses these two rules too.
export const nameRule = z
  .string('Enter your name')
  .trim()
  .min(1, 'Enter your name')
  .max(60, 'Use 60 characters or fewer');

export const passwordRule = z
  .string('Enter a password')
  .min(8, 'Use at least 8 characters')
  // bcrypt ignores everything after 72 bytes, so refuse it instead.
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password');

const signUpSchema = z.object({ name: nameRule, email, password: passwordRule });

const logInSchema = z.object({
  email,
  password: z.string('Enter your password').min(1, 'Enter your password'),
});

// Online, every request reaches us through Cloudflare, so req.ip is Cloudflare's address
// and all visitors would share one limit. Cloudflare puts the visitor's own address in
// this header. Elsewhere anyone could fake the header, so it is only used on Render.
function visitorKey(req) {
  const ip = (env.isRender && req.get('cf-connecting-ip')) || req.ip;
  return ipKeyGenerator(ip);
}

// Slows down anyone trying to guess passwords.
export const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: visitorKey,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
  skip: () => env.isTest,
});

export const authRouter = Router();

authRouter.post('/signup', limiter, validateBody(signUpSchema), signUp);
authRouter.post('/login', limiter, validateBody(logInSchema), logIn);
authRouter.post('/logout', logOut);
authRouter.get('/me', requireAuth, getMe);

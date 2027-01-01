import { endSession, startSession } from '../middlewares/auth.middleware.js';
import { isPro } from '../models/user.model.js';
import * as authService from '../services/auth.service.js';
import { renewPro } from '../services/pro.service.js';

// Choose what the browser may see, so new private fields are never sent by accident.
export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, cashPaise: user.cashPaise, isPro: isPro(user) };
}

export async function signUp(req, res) {
  const user = await authService.signUp(req.body);
  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
}

export async function logIn(req, res) {
  const user = await renewPro(await authService.logIn(req.body));
  startSession(res, user);
  res.json({ user: publicUser(user) });
}

export function logOut(req, res) {
  endSession(res);
  res.status(204).end();
}

export async function getMe(req, res) {
  res.json({ user: publicUser(await renewPro(req.user)) });
}

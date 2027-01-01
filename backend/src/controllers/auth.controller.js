import { endSession, startSession } from '../middlewares/auth.middleware.js';
import * as authService from '../services/auth.service.js';

// Choose what the browser may see, so new private fields are never sent by accident.
export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, cashPaise: user.cashPaise };
}

export async function signUp(req, res) {
  const user = await authService.signUp(req.body);
  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
}

export async function logIn(req, res) {
  const user = await authService.logIn(req.body);
  startSession(res, user);
  res.json({ user: publicUser(user) });
}

export function logOut(req, res) {
  endSession(res);
  res.status(204).end();
}

export function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}

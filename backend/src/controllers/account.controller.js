import { startSession } from '../middlewares/auth.middleware.js';
import { HttpError } from '../middlewares/error.middleware.js';
import { isPro, STARTING_CASH_PAISE } from '../models/user.model.js';
import * as accountService from '../services/account.service.js';
import { makeTradebook } from '../services/tradebook.service.js';
import { publicUser } from './auth.controller.js';

export async function getAccount(req, res) {
  res.json(await accountService.getAccount(req.user));
}

export async function changeName(req, res) {
  const user = await accountService.changeName(req.user, req.body.name);
  res.json({ user: publicUser(user) });
}

export async function changePassword(req, res) {
  const user = await accountService.changePassword(req.user.id, req.body);
  startSession(res, user); // a new login for this browser, because all older ones stop working
  res.status(204).end();
}

export async function startAgain(req, res) {
  const { cashPaise } = req.body;
  if (cashPaise > STARTING_CASH_PAISE && !isPro(req.user)) throw new HttpError(403, 'This is part of CashGrid Pro');
  const user = await accountService.startAgain(req.user.id, cashPaise);
  res.json({ user: publicUser(user) });
}

export async function getTradebook(req, res) {
  const file = await makeTradebook(req.user);
  // attachment tells the browser to download the answer as a file with this name.
  res.attachment('CashGrid-trades.xlsx').send(file);
}

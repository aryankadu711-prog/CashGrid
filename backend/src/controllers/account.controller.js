import { startSession } from '../middlewares/auth.middleware.js';
import * as accountService from '../services/account.service.js';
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
  const user = await accountService.startAgain(req.user.id);
  res.json({ user: publicUser(user) });
}

export async function getTradebook(req, res) {
  const csv = await accountService.makeTradebook(req.user.id);
  // attachment tells the browser to download the answer as a file with this name.
  res.attachment('cashgrid-tradebook.csv').send(csv);
}

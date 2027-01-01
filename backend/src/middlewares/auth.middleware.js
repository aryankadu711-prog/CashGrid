import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isPro, User } from '../models/user.model.js';
import { HttpError } from './error.middleware.js';

const COOKIE = 'cashgrid_session';
const WEEK_IN_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions = {
  httpOnly: true, // JavaScript on the page can't read it
  secure: env.isProduction, // sent only over https once the site is live
  sameSite: 'lax', // not sent when another website submits a form to ours
};

// The token says "this is user X" and is signed with JWT_SECRET,
// so the server notices if anyone changes it.
export function startSession(res, user) {
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: WEEK_IN_SECONDS });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: WEEK_IN_SECONDS * 1000 });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

// Returns what the token says: sub is the user's id and iat is when they logged in, in seconds.
// Throws when the token is missing, changed or too old.
function readSession(cookies) {
  return jwt.verify(cookies[COOKIE], env.jwtSecret, { algorithms: ['HS256'] });
}

// Finds the user of a login cookie, or throws. The live price connection uses this too.
export async function findUser(cookies) {
  let session;
  try {
    session = readSession(cookies);
  } catch {
    throw new HttpError(401, 'Please log in');
  }

  const user = await User.findById(session.sub);
  // Changing the password ends every login from before that moment, on all devices.
  const changedAt = Math.floor((user?.passwordChangedAt ?? 0) / 1000);
  if (!user || session.iat < changedAt) throw new HttpError(401, 'Please log in');
  return user;
}

// Put this in front of any route that needs a logged-in user.
// The controller can then use req.user.
export async function requireAuth(req, res, next) {
  req.user = await findUser(req.cookies);
  next();
}

// Put this after requireAuth, in front of a route that only CashGrid Pro may use.
export function requirePro(req, res, next) {
  if (!isPro(req.user)) throw new HttpError(403, 'This is part of CashGrid Pro');
  next();
}

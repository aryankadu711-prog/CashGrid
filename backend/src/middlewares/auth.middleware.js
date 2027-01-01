import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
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
export function readSession(cookies) {
  return jwt.verify(cookies[COOKIE], env.jwtSecret, { algorithms: ['HS256'] });
}

// Put this in front of any route that needs a logged-in user.
// The controller can then use req.user.
export async function requireAuth(req, res, next) {
  let session;
  try {
    session = readSession(req.cookies);
  } catch {
    throw new HttpError(401, 'Please log in');
  }

  req.user = await User.findById(session.sub);
  if (!req.user) throw new HttpError(401, 'Please log in');

  // Changing the password ends every login from before that moment, on all devices.
  const changedAt = Math.floor((req.user.passwordChangedAt ?? 0) / 1000);
  if (session.iat < changedAt) throw new HttpError(401, 'Please log in');
  next();
}

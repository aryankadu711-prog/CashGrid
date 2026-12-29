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

// Returns the id of the logged-in user, or throws when the token is missing, changed or too old.
export function readSession(cookies) {
  return jwt.verify(cookies[COOKIE], env.jwtSecret, { algorithms: ['HS256'] }).sub;
}

// Put this in front of any route that needs a logged-in user.
// The controller can then use req.user.
export async function requireAuth(req, res, next) {
  let userId;
  try {
    userId = readSession(req.cookies);
  } catch {
    throw new HttpError(401, 'Please log in');
  }

  req.user = await User.findById(userId);
  if (!req.user) throw new HttpError(401, 'Please log in');
  next();
}

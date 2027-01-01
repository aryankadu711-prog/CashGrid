import bcrypt from 'bcryptjs';
import { HttpError } from '../middlewares/error.middleware.js';
import { User } from '../models/user.model.js';

// A service holds the rules of the app. It knows nothing about requests or cookies.

// Higher is slower, for us and for anyone trying to guess passwords.
export const HASH_ROUNDS = 12;

// Compared against when the email is unknown, so that both kinds of failed login
// take the same time and nobody can find out which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', HASH_ROUNDS);

export async function signUp({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);

  try {
    return await User.create({ name, email, passwordHash });
  } catch (error) {
    // 11000 is MongoDB's code for "this value must be unique".
    if (error.code === 11000) {
      throw new HttpError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

export async function logIn({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !matches) throw new HttpError(401, 'Wrong email or password');
  return user;
}

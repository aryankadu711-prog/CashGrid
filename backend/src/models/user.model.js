import mongoose from 'mongoose';

// Money is stored in paise as a whole number: 1 rupee = 100 paise.
export const STARTING_CASH_PAISE = 1_00_000 * 100;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique makes the database itself refuse a second account with the same email.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false leaves the hash out of every query that doesn't ask for it.
    passwordHash: { type: String, required: true, select: false },
    passwordChangedAt: Date, // empty until the first change
    proUntil: Date, // CashGrid Pro is on until this moment. Empty for someone who never had it
    trialStartedAt: Date, // empty until the free week, which an account gets once
    cashPaise: {
      type: Number,
      required: true,
      default: STARTING_CASH_PAISE,
      min: 0,
      validate: Number.isInteger,
    },
  },
  { timestamps: true },
);

export const isPro = (user) => user.proUntil > new Date();

export const User = mongoose.model('User', userSchema);

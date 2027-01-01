import mongoose from 'mongoose';

// One Pro plan that a user started to buy. Razorpay, the payment service, owns the truth about
// it, and this is our copy. Card and UPI details never come here: Razorpay keeps those.
const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // PRACTICE is our own pretend payment, for a site without Razorpay keys. We renew those ourselves.
    provider: { type: String, enum: ['RAZORPAY', 'PRACTICE'], required: true, default: 'RAZORPAY' },
    razorpayId: { type: String, required: true, unique: true }, // such as sub_00000000000001, or practice_… for our own
    cycle: { type: String, enum: ['MONTHLY', 'YEARLY'], required: true },
    pricePaise: { type: Number, required: true },
    // Razorpay's own words: created, authenticated, active, pending, halted, cancelled, completed, expired.
    status: { type: String, required: true, default: 'created' },
    payUrl: String, // Razorpay's own page for this payment, in case its window can't open on ours
    paidUntil: Date, // the end of the month or year that is paid
    method: { type: String, enum: ['CARD', 'UPI'] }, // how a practice payment was made
    payments: [{ _id: false, paidAt: Date, amountPaise: Number }], // only for practice payments, oldest first
    willCancel: { type: Boolean, default: false }, // the user cancelled, and the paid time is still running
    checkedAt: Date, // when we last asked Razorpay
  },
  { timestamps: true },
);

export const Subscription = mongoose.model('Subscription', subscriptionSchema);

// Razorpay wants a plan (a price and how often) before it makes subscriptions.
// We create each plan once and remember its id here.
const razorpayPlanSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // the account, cycle and price, so a new price makes a new plan
  razorpayId: { type: String, required: true },
});

export const RazorpayPlan = mongoose.model('RazorpayPlan', razorpayPlanSchema);

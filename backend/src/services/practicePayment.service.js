import { randomUUID } from 'node:crypto';
import { Subscription } from '../models/subscription.model.js';

// Pretend payments, for a site without Razorpay keys. No money moves and no card details arrive here:
// the browser only says which way of paying was chosen.
const PREFIX = 'practice_';

// The same date one month or year later. 31 January becomes the last day of February.
export function addPeriod(date, cycle, count = 1) {
  const next = new Date(date);
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + count * (cycle === 'MONTHLY' ? 1 : 12));
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
}

export function createPractice({ userId, cycle, pricePaise, method, now = new Date() }) {
  return Subscription.create({
    user: userId,
    provider: 'PRACTICE',
    razorpayId: `${PREFIX}${randomUUID()}`,
    cycle,
    pricePaise,
    method,
    status: 'active',
    paidUntil: addPeriod(now, cycle),
    payments: [{ paidAt: now, amountPaise: pricePaise }],
  });
}

// Takes the next pretend payment. Each one starts where the last paid period ends.
// The filter makes two requests at the same moment take one payment, not two.
export async function chargeAgain({ _id, paidUntil, cycle, pricePaise, createdAt, payments }, paidAt) {
  const next = addPeriod(createdAt, cycle, payments.length + 1); // counted from the first day, so 31 January keeps its 31
  await Subscription.updateOne(
    { _id, paidUntil, willCancel: false, status: 'active' },
    { $set: { paidUntil: next }, $push: { payments: { paidAt, amountPaise: pricePaise } } },
  );
  return Subscription.findById(_id);
}

// Does what Razorpay would have done since the last visit: takes every payment that was due,
// or ends a plan that the user cancelled.
export async function catchUp(subscription, now = new Date()) {
  let current = subscription;
  while (current.status === 'active' && current.paidUntil <= now) {
    if (current.willCancel) {
      current.status = 'cancelled';
      return current.save();
    }
    current = await chargeAgain(current, current.paidUntil);
  }
  return current;
}

import { env } from '../config/env.js';
import { HttpError } from '../middlewares/error.middleware.js';
import { RazorpayPlan, Subscription } from '../models/subscription.model.js';
import { isPro, User } from '../models/user.model.js';
import { catchUp, chargeAgain, createPractice } from './practicePayment.service.js';
import * as razorpay from './razorpay.service.js';

const DAY = 24 * 60 * 60 * 1000;
const TRIAL = 7 * DAY;
// Razorpay can need some hours to take the next payment, so Pro stays on a little longer.
const GRACE = DAY;
const CHECK_AGAIN = 10 * 1000;

// What Pro costs. Razorpay takes the money again after each period, for ten years at most.
export const plans = {
  MONTHLY: { pricePaise: 199_00, period: 'monthly', name: 'CashGrid Pro, monthly', totalCount: 120 },
  YEARLY: { pricePaise: 1999_00, period: 'yearly', name: 'CashGrid Pro, yearly', totalCount: 10 },
};

const FINISHED = ['cancelled', 'completed', 'expired'];
const RUNNING = ['authenticated', 'active', 'pending', 'halted'];
const findOpen = (userId, filter = {}) =>
  Subscription.find({ user: userId, status: { $nin: FINISHED }, ...filter }).sort({ createdAt: -1 });

// Keeps the later date, so a shorter payment never takes time away.
const extendPro = (userId, until) => User.updateOne({ _id: userId }, { $max: { proUntil: until } });

// Copies what Razorpay says about a subscription to our database.
async function save(subscription, remote) {
  subscription.status = remote.status;
  subscription.checkedAt = new Date();
  // While a payment is failing, current_end can belong to a period that nobody paid.
  if (remote.status === 'active' && remote.current_end) {
    subscription.paidUntil = new Date(remote.current_end * 1000); // Razorpay counts in seconds
    await extendPro(subscription.user, new Date(subscription.paidUntil.getTime() + GRACE));
  }
  await subscription.save();
}

// Asks Razorpay what happened to this user's subscriptions, such as a renewal.
async function checkSubscriptions(userId) {
  for (const practice of await findOpen(userId, { provider: 'PRACTICE' })) {
    const { paidUntil } = await catchUp(practice);
    await extendPro(userId, paidUntil);
  }

  if (!razorpay.canPay()) return;
  const open = await findOpen(userId, { provider: 'RAZORPAY' }).limit(5);
  const old = open.filter(({ checkedAt }) => !checkedAt || Date.now() - checkedAt > CHECK_AGAIN);
  await Promise.all(
    old.map(async (subscription) => {
      try {
        await save(subscription, await razorpay.fetchSubscription(subscription.razorpayId));
      } catch (error) {
        // The page still works with what we knew before.
        if (!(error instanceof HttpError)) throw error;
      }
    }),
  );
}

// Everything the Pro page and the Account page show.
export async function getPro(userId) {
  await checkSubscriptions(userId);
  const [user, running] = await Promise.all([User.findById(userId), findOpen(userId, { status: { $in: RUNNING } }).findOne()]);
  return {
    isPro: isPro(user),
    proUntil: user.proUntil ?? null,
    canTry: !user.trialStartedAt && !user.proUntil,
    payWith: razorpay.canPay() ? 'RAZORPAY' : 'PRACTICE',
    subscription: running && {
      cycle: running.cycle,
      pricePaise: running.pricePaise,
      status: running.status,
      paidUntil: running.paidUntil ?? null,
      willCancel: running.willCancel,
      isPractice: running.provider === 'PRACTICE',
      method: running.method ?? null,
      payments: running.payments.toReversed(), // the newest first
    },
    plans: Object.entries(plans).map(([cycle, { pricePaise }]) => ({ cycle, pricePaise })),
  };
}

// The user from the login, with Pro renewed if Razorpay took the next payment in the meantime.
export async function renewPro(user) {
  if (!user.proUntil || isPro(user)) return user;
  await checkSubscriptions(user.id);
  return User.findById(user.id);
}

// Seven days of Pro without paying, once for each account.
export async function startTrial(userId) {
  // The filter and the change are one step, so two clicks at the same moment give one trial.
  const user = await User.findOneAndUpdate(
    { _id: userId, trialStartedAt: null, proUntil: null },
    { trialStartedAt: new Date(), proUntil: new Date(Date.now() + TRIAL) },
    { returnDocument: 'after' },
  );
  if (!user) throw new HttpError(409, 'You have already tried Pro');
  return user;
}

async function findPlanId(cycle) {
  const { pricePaise, period, name } = plans[cycle];
  const key = `${env.razorpayKeyId}:${cycle}:${pricePaise}`;
  const known = await RazorpayPlan.findOne({ key });
  if (known) return known.razorpayId;
  const { id } = await razorpay.createPlan({ period, name, pricePaise });
  // If two people were first at the same moment, both plans work and one is remembered.
  await RazorpayPlan.updateOne({ key }, { $setOnInsert: { razorpayId: id } }, { upsert: true });
  return id;
}

// The plans that could still take money. Nobody may have two of those.
async function refuseSecondPlan(userId) {
  await checkSubscriptions(userId);
  const open = await findOpen(userId);
  if (open.some(({ status, willCancel }) => RUNNING.includes(status) && !willCancel)) {
    throw new HttpError(409, 'You already have a Pro plan');
  }
  return open;
}

// A pretend payment, which always goes through.
export async function payPractice(userId, { cycle, method }) {
  if (razorpay.canPay()) throw new HttpError(409, 'Please pay with Razorpay');
  await refuseSecondPlan(userId);
  const { paidUntil } = await createPractice({ userId, cycle, method, pricePaise: plans[cycle].pricePaise });
  await extendPro(userId, paidUntil);
}

// Takes the next pretend payment right now, so that you can see a renewal without waiting a month.
export async function renewPractice(userId) {
  await checkSubscriptions(userId);
  const running = await findOpen(userId, { provider: 'PRACTICE', willCancel: false }).findOne();
  if (!running) throw new HttpError(409, 'You have no plan to renew');
  const { paidUntil } = await chargeAgain(running, new Date());
  await extendPro(userId, paidUntil);
}

// Prepares a payment. The browser then opens Razorpay's window with the answer.
export async function subscribe(userId, cycle) {
  if (!razorpay.canPay()) throw new HttpError(409, 'Payments are not switched on yet');
  const open = await refuseSecondPlan(userId);

  const { pricePaise, totalCount } = plans[cycle];
  // Someone who closed the window and came back pays the same one, not a second one.
  let subscription = open.find((item) => item.status === 'created' && item.cycle === cycle && item.pricePaise === pricePaise);
  if (!subscription) {
    const remote = await razorpay.createSubscription({ planId: await findPlanId(cycle), totalCount });
    subscription = await Subscription.create({
      user: userId,
      razorpayId: remote.id,
      cycle,
      pricePaise,
      status: remote.status,
      payUrl: remote.short_url,
    });
  }
  return { keyId: env.razorpayKeyId, subscriptionId: subscription.razorpayId, payUrl: subscription.payUrl };
}

// Runs after the payment. Never trust the browser alone: check the signature, then ask Razorpay.
export async function confirmPayment(userId, { paymentId, subscriptionId, signature }) {
  const subscription = await Subscription.findOne({ user: userId, razorpayId: subscriptionId });
  if (!subscription || !razorpay.canPay() || !razorpay.isRealPayment({ paymentId, subscriptionId, signature })) {
    throw new HttpError(400, 'This payment could not be checked');
  }
  await save(subscription, await razorpay.fetchSubscription(subscriptionId));
  // The payment is real, but Razorpay may still be busy with it. Don't let the user wait for that.
  if (['created', 'authenticated'].includes(subscription.status)) {
    if (subscription.status === 'created') {
      subscription.status = 'authenticated';
      await subscription.save();
    }
    await extendPro(userId, new Date(Date.now() + GRACE));
  }
}

// Stops the next payments. The time that is already paid stays.
export async function cancel(userId) {
  await checkSubscriptions(userId);
  const running = await findOpen(userId, { status: { $in: RUNNING }, willCancel: false });
  if (running.length === 0) throw new HttpError(409, 'You have no plan to cancel');
  for (const subscription of running) {
    if (subscription.provider === 'PRACTICE') {
      subscription.willCancel = true;
      await subscription.save();
      continue;
    }
    // Razorpay can wait for the end of a period only when one is running.
    const atCycleEnd = subscription.status === 'active';
    const remote = await razorpay.cancelSubscription(subscription.razorpayId, atCycleEnd);
    subscription.willCancel = true;
    await save(subscription, remote);
  }
}

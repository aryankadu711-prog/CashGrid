import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { HttpError } from '../middlewares/error.middleware.js';

// The only file that talks to Razorpay. Its guide: https://razorpay.com/docs/payments/subscriptions/
const ADDRESS = 'https://api.razorpay.com/v1';
const PATIENCE = 10_000; // milliseconds to wait for an answer

// Payments work only after both keys are added. Without them, the rest of CashGrid works as usual.
export const canPay = () => Boolean(env.razorpayKeyId && env.razorpayKeySecret);

async function call(path, body) {
  let res;
  let data;
  try {
    res = await fetch(`${ADDRESS}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        // The key id and the secret are our user name and password at Razorpay.
        Authorization: `Basic ${Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(PATIENCE),
    });
    data = await res.json();
  } catch (error) {
    console.error('Razorpay did not answer:', error.message);
    throw new HttpError(424, 'The payment service did not answer. Please try again in a moment.');
  }
  if (!res.ok) {
    console.error(`Razorpay refused ${path}:`, data?.error?.description);
    throw new HttpError(424, 'The payment service refused this. Please try again later.');
  }
  return data;
}

export const createPlan = ({ period, name, pricePaise }) =>
  call('/plans', { period, interval: 1, item: { name, amount: pricePaise, currency: 'INR' } });

// total_count is how many times Razorpay may take the money before the subscription ends.
export const createSubscription = ({ planId, totalCount }) =>
  call('/subscriptions', { plan_id: planId, total_count: totalCount, customer_notify: false });

export const fetchSubscription = (id) => call(`/subscriptions/${id}`);

export const cancelSubscription = (id, atCycleEnd) =>
  call(`/subscriptions/${id}/cancel`, { cancel_at_cycle_end: atCycleEnd });

// After a payment, the browser hands us a signature. Only Razorpay and we know the secret, so a
// signature that matches proves that Razorpay wrote it, and that nobody made the payment up.
export function isRealPayment({ paymentId, subscriptionId, signature }) {
  const expected = createHmac('sha256', env.razorpayKeySecret).update(`${paymentId}|${subscriptionId}`).digest();
  const given = Buffer.from(signature, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

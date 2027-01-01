// What CashGrid Pro adds. The Pro page and the Pricing page both show this list.
export const proFeatures = [
  {
    title: 'Price bands and RSI on charts',
    text: 'See when a price moves more than usual, and when it rose or fell very fast.',
    icon: 'M4 17c4-9 6 2 9-5s4-6 7-7M4 21h16',
  },
  {
    title: 'Your overall trading report',
    text: 'How good is your trading, really? Your biggest fall, your best months and the stocks that made you money.',
    icon: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6M14 3v5h5',
  },
  {
    title: 'Price alerts',
    text: 'Press the bell next to any stock, and get a message when it reaches your price.',
    icon: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  },
  {
    title: 'A bigger fresh start',
    text: 'Practise with ₹10 lakh or ₹50 lakh of virtual cash instead of ₹1 lakh.',
    icon: 'M4 8h16v11H4zM8 8V5h8v3M12 11v5M9.5 13.5h5',
  },
  {
    title: 'A Pro badge',
    text: 'Gold, next to your name.',
    icon: 'M12 3l2.6 5.6 6 .7-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.7z',
  },
];

// The same as in backend/src/services/pro.service.js, for visitors. Members get the prices from the server.
export const cycles = {
  MONTHLY: { name: 'Monthly', each: 'month', pricePaise: 199_00 },
  YEARLY: { name: 'Yearly', each: 'year', pricePaise: 1999_00 },
};

const ordinaryRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatPrice = (paise) => ordinaryRupees.format(paise / 100);

const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
export const formatDate = (date) => longDate.format(new Date(date));

// What to say about somebody's plan, in one sentence. pro is the answer of GET /api/pro.
export function describePlan({ isPro, proUntil, subscription }) {
  if (!isPro) return 'You are on the free plan.';
  if (!subscription) return `Your free week of Pro ends on ${formatDate(proUntil)}.`;
  const { status, paidUntil, willCancel } = subscription;
  if (willCancel) return `Cancelled. Pro stays on until ${formatDate(paidUntil ?? proUntil)}.`;
  if (status === 'pending' || status === 'halted') return 'The last payment did not go through, so Pro will end soon.';
  return paidUntil ? `Renews on ${formatDate(paidUntil)}.` : 'Your payment is being finished.';
}

const CHECKOUT = 'https://checkout.razorpay.com/v1/checkout.js';
let checkout = null; // the download, so it happens once

// Razorpay's payment window comes as a script from their website, downloaded only when somebody pays.
function loadCheckout() {
  checkout ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT;
    script.onload = resolve;
    script.onerror = () => {
      checkout = null; // so that the next click tries again
      script.remove();
      reject(new Error('The payment window could not open.'));
    };
    document.head.append(script);
  });
  return checkout;
}

// Opens Razorpay's window. Card numbers are typed there, so they never reach CashGrid.
// Gives what Razorpay says about the payment, or null when the user closes the window.
export async function openCheckout({ keyId, subscriptionId, description, user }) {
  await loadCheckout();
  return new Promise((resolve) => {
    new window.Razorpay({
      key: keyId,
      subscription_id: subscriptionId,
      name: 'CashGrid Pro',
      description,
      prefill: { name: user.name, email: user.email },
      theme: { color: '#3d54c4' },
      handler: (answer) =>
        resolve({
          paymentId: answer.razorpay_payment_id,
          subscriptionId: answer.razorpay_subscription_id,
          signature: answer.razorpay_signature,
        }),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}

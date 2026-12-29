const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const change = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  signDisplay: 'exceptZero',
});
const percent = new Intl.NumberFormat('en-IN', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero', // shows + and -, but not on 0.00%
});

// The server sends paise. Turn them into rupees only to show them.
export function formatPaise(paise) {
  return rupees.format(paise / 100);
}

// Same as formatPaise, with + in front of a gain.
export function formatChange(paise) {
  return change.format(paise / 100);
}

export function formatPercent(fraction) {
  return percent.format(fraction);
}

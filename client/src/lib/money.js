const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

// The server sends paise. Turn them into rupees only to show them.
export function formatPaise(paise) {
  return rupees.format(paise / 100);
}

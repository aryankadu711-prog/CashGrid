// The only cards that the practice checkout takes. Both are well-known test numbers that belong to nobody.
export const testCards = { good: '4111 1111 1111 1111', declined: '4000 0000 0000 0002' };

const digits = (text) => text.replace(/\D/g, '');

// Writes a card number in groups of four, and a date as 12 / 30, while somebody types.
export const formatCard = (text) => digits(text).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');
export const formatExpiry = (text) => digits(text).slice(0, 4).replace(/^(..)(?=.)/, '$1 / ');

// Gives one message for each wrong field. An empty object means that everything is fine.
export function checkCard({ number, expiry, cvv }, now = new Date()) {
  const errors = {};
  if (!Object.values(testCards).includes(number)) {
    errors.number = `Use the test card ${testCards.good}. Please never type a real card here.`;
  } else if (number === testCards.declined) {
    errors.number = 'This card was declined. Try the other test card.';
  }
  const month = Number(expiry.slice(0, 2));
  const year = 2000 + Number(expiry.slice(5));
  // A card works until the end of its month.
  if (expiry.length !== 7 || month < 1 || month > 12 || new Date(year, month, 1) <= now) errors.expiry = 'Type a date in the future';
  if (!/^\d{3}$/.test(cvv)) errors.cvv = 'Type any 3 digits';
  return errors;
}

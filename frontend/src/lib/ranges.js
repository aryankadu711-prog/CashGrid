// The time ranges above each chart. months is how far back to look.
// 1D has no months, because it shows today minute by minute instead of one step a day.
export const ranges = [
  { name: '1D' },
  { name: '1M', months: 1 },
  { name: '6M', months: 6 },
  { name: '1Y', months: 12 },
  { name: '5Y', months: 60 },
];

// Gives the day that many months before another day, both like 2026-12-31.
export function monthsBefore(day, months) {
  const date = new Date(day); // a date without a time is midnight in UTC, so use UTC below
  const dayOfMonth = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() - months);
  // 31 March minus one month would be 31 February. JavaScript turns that into 3 March,
  // so go back to the last day of the month before.
  if (date.getUTCDate() !== dayOfMonth) date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

// The candles from that many months ago until now.
export function lastMonths(candles, months) {
  if (candles.length === 0) return [];
  const from = monthsBefore(candles.at(-1).time, months);
  return candles.filter((candle) => candle.time >= from);
}

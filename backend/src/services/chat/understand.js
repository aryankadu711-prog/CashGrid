import { indianDay } from '../dailyPrice.service.js';

// This file turns what somebody typed into facts: which stocks, which day, which period.
// It uses no database, so it is easy to test.

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

// Small letters and single spaces, and no marks except the ones used in dates, times and L&T.
export const clean = (text) =>
  text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}&/:.-]+/gu, ' ').replace(/[.:]+(?=\s|$)/g, '').trim();

// Is this the same word with at most one typing mistake? Such as "relaince" for "reliance".
export function isClose(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const swapped = a[i] === b[i + 1] && a[i + 1] === b[i];
  return (
    a.slice(i + 1) === b.slice(i + 1) || // another letter
    a.slice(i + 1) === b.slice(i) || // one letter too many
    a.slice(i) === b.slice(i + 1) || // a letter is missing
    (swapped && a.slice(i + 2) === b.slice(i + 2))
  );
}

// Makes a function that says if the text has one of these words or phrases.
export function makeHas(text) {
  const words = text.split(/[\s/]+/);
  return (...wanted) =>
    wanted.some((item) => (item.includes(' ') ? ` ${text} `.includes(` ${item} `) : words.some((word) => isClose(word, item))));
}

// What people call these companies, besides the symbol and the full name.
const nicknames = {
  ADANIPORTS: ['adani'],
  ASIANPAINT: ['asian paint'],
  AXISBANK: ['axis'],
  BAJFINANCE: ['bajaj'],
  BHARTIARTL: ['airtel', 'bharti'],
  HCLTECH: ['hcl', 'hcl tech'],
  HDFCBANK: ['hdfc'],
  HINDUNILVR: ['hul', 'unilever'],
  ICICIBANK: ['icici'],
  KOTAKBANK: ['kotak', 'kotak bank'],
  LT: ['l&t', 'larsen'],
  MARUTI: ['suzuki'],
  NESTLEIND: ['nestle'],
  ONGC: ['oil and natural gas'],
  POWERGRID: ['power grid'],
  RELIANCE: ['ril', 'jio'],
  SBIN: ['sbi', 'state bank'],
  SUNPHARMA: ['sun pharmaceutical'],
  TCS: ['tata consultancy'],
  TITAN: ['titan'],
  ULTRACEMCO: ['ultratech', 'ultra tech'],
};

// The stocks in the text, in the order they were written.
export function findStocks(text, stocks) {
  const names = stocks.flatMap((stock) =>
    [stock.symbol, stock.name, ...(nicknames[stock.symbol] ?? [])].map((name) => ({ name: clean(name), stock })),
  );
  names.sort((a, b) => b.name.length - a.name.length); // "tata steel" before "steel"

  let rest = ` ${text} `;
  const found = [];
  const take = (stock, place, name) => {
    found.push({ stock, place });
    rest = rest.replace(name, '#'.repeat(name.length)); // the same length keeps the places right
  };
  for (const { name, stock } of names) {
    const place = rest.indexOf(` ${name} `);
    if (place !== -1) take(stock, place, name);
  }
  // Then again, allowing one typing mistake.
  for (const word of rest.split(' ').filter((item) => item.length >= 5 && !item.startsWith('#'))) {
    const match = names.find(({ name }) => isClose(word, name));
    if (match) take(match.stock, rest.indexOf(word), word);
  }
  const inOrder = found.sort((a, b) => a.place - b.place).map(({ stock }) => stock);
  return [...new Set(inOrder)];
}

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
// Any ending is fine, such as "septmber", but "market" and "maybe" are not months.
const monthWord = '(?!market|maruti|mark|maybe|deci|sepa)(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const numberWords = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
const amount = `(\\d+|${Object.keys(numberWords).join('|')})`;
const toNumber = (word) => numberWords[word] ?? Number(word);

// In "5/3/26" the year is 2026.
const fullYear = (year) => (year < 100 ? 2000 + year : year);

// Gives a day such as 2026-03-05, or null for a day that does not exist, such as 31 February.
function makeDay(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date.toISOString().slice(0, 10) : null;
}

const moveDay = (day, count) => new Date(new Date(day).getTime() + count * DAY).toISOString().slice(0, 10);

function moveMonths(day, count) {
  const [year, month, date] = day.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1 + count, 1));
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate(); // the last day of that month
  return makeDay(first.getUTCFullYear(), first.getUTCMonth() + 1, Math.min(date, last));
}

function moveBack(day, count, unit) {
  if (unit === 'day') return moveDay(day, -count);
  if (unit === 'week') return moveDay(day, -7 * count);
  return moveMonths(day, unit === 'month' ? -count : -12 * count);
}

function findDay(text, today) {
  const year = Number(today.slice(0, 4));
  let match;

  if ((match = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))) {
    return { day: makeDay(+match[1], +match[2], +match[3]) };
  }
  // India writes the day first: 5/3/2026 is 5 March.
  if ((match = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/))) {
    return { day: makeDay(fullYear(+match[3]), +match[2], +match[1]) };
  }

  const dayFirst = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${monthWord}(?: (\\d{4}))?\\b`));
  const monthFirst = text.match(new RegExp(`\\b${monthWord} (\\d{1,2})(?:st|nd|rd|th)?(?: (\\d{4}))?\\b`));
  if (dayFirst || monthFirst) {
    const [date, name, given] = dayFirst
      ? [dayFirst[1], dayFirst[2], dayFirst[3]]
      : [monthFirst[2], monthFirst[1], monthFirst[3]];
    const month = months.indexOf(name) + 1;
    const day = makeDay(given ? +given : year, month, +date);
    // Without a year, "5 March" is the last one that has been.
    return { day: !given && day > today ? makeDay(year - 1, month, +date) : day };
  }

  if (/\b(day before yesterday|parso)\b/.test(text)) return { day: moveDay(today, -2) };
  if (/\b(yest[a-z]*day|kal)\b/.test(text)) return { day: moveDay(today, -1) };
  if (/\btomorrow\b/.test(text)) return { day: moveDay(today, 1) };
  if ((match = text.match(new RegExp(`\\b${amount} (day|week|month|year)s? (?:ago|back|before)\\b`)))) {
    return { day: moveBack(today, toNumber(match[1]), match[2]) };
  }
  const weekday = weekdays.findIndex((name) => new RegExp(`\\b${name}\\b`).test(text));
  if (weekday !== -1) {
    const back = (new Date(today).getUTCDay() - weekday + 7) % 7 || 7; // never today itself
    return { day: moveDay(today, -back) };
  }
  if (/\b(today|aaj)\b/.test(text)) return { day: today };
  return null;
}

function findClock(text) {
  let match;
  if (/\bnoon\b/.test(text)) return [12, 0];
  if (/\bmidnight\b/.test(text)) return [0, 0];
  if ((match = text.match(/\b(\d{1,2})(?:[:.](\d{2}))? ?(am|pm|a\.m|p\.m)\b/))) {
    const hour = (+match[1] % 12) + (match[3][0] === 'p' ? 12 : 0);
    return +match[1] <= 12 ? [hour, +(match[2] ?? 0)] : null;
  }
  if ((match = text.match(/\b(\d{1,2}):(\d{2})\b/))) return [+match[1], +match[2]];
  return null;
}

// The moment somebody asks about, in Indian time. null when the text has none.
// { day: '2026-03-05', time: null } is a whole day, and time is set for a minute of that day.
// { wrong: true } means that the day or the time does not exist.
export function findWhen(text, now) {
  const match = text.match(new RegExp(`\\b${amount} (minute|min|hour|hr)s? (?:ago|back|before)\\b`));
  if (match) {
    const time = now - toNumber(match[1]) * (match[2].startsWith('m') ? MINUTE : HOUR);
    return { day: indianDay(time), time };
  }

  const today = indianDay(now);
  const found = findDay(text, today);
  const clock = findClock(text);
  if (!found && !clock) return null;
  if (found && !found.day) return { wrong: true };

  const day = found?.day ?? today;
  if (!clock) return { day, time: null };
  const [hour, minute] = clock;
  if (hour > 23 || minute > 59) return { wrong: true };
  const two = (number) => String(number).padStart(2, '0');
  return { day, time: Date.parse(`${day}T${two(hour)}:${two(minute)}:00+05:30`) };
}

// A stretch of time, such as "the last 6 months" or "March 2025".
// Gives { from, to, name } or null. Without to, it runs until now.
export function findPeriod(text, now) {
  const today = indianDay(now);

  // A whole month or year, unless the text names one day of it.
  const month = text.match(new RegExp(`\\b${monthWord} (\\d{4})\\b`));
  const year = text.match(/\b(?:in|of|during|year) (20\d{2})\b/);
  if (month && !findDay(text, today)) {
    const number = months.indexOf(month[1]) + 1;
    const from = makeDay(+month[2], number, 1);
    const name = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(from));
    return { from, to: moveDay(moveMonths(from, 1), -1), name };
  }
  if (year && !findDay(text, today)) return { from: `${year[1]}-01-01`, to: `${year[1]}-12-31`, name: year[1] };

  const match = text.match(new RegExp(`\\b(?:last|past|previous|in|over|for|since)(?: the)?(?: (?:last|past))? (?:${amount} )?(day|week|month|year)s?\\b(?! (?:ago|back|before))`));
  if (match) {
    const count = match[1] ? toNumber(match[1]) : 1;
    return { from: moveBack(today, count, match[2]), name: `the last ${count === 1 ? match[2] : `${count} ${match[2]}s`}` };
  }
  const short = text.match(new RegExp(`\\b${amount} ?(day|week|month|year)s?\\b(?! (?:ago|back|before))`));
  if (short) {
    const count = toNumber(short[1]);
    return { from: moveBack(today, count, short[2]), name: `the last ${count === 1 ? short[2] : `${count} ${short[2]}s`}` };
  }
  if (/\bthis year\b/.test(text)) return { from: `${today.slice(0, 4)}-01-01`, name: 'this year so far' };
  if (/\bthis month\b/.test(text)) return { from: `${today.slice(0, 7)}-01`, name: 'this month so far' };
  if (/\bthis week\b/.test(text)) {
    return { from: moveDay(today, -((new Date(today).getUTCDay() + 6) % 7)), name: 'this week so far' };
  }
  if (/\b(ever|all time|5y)\b/.test(text)) return { from: '0000-00-00', name: 'all the years I know' };
  return null;
}

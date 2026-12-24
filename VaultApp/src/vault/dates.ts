/** Dates without a time are kept as YYYY-MM-DD, so no time zone can shift them. */
export type Day = string;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const two = (n: number) => String(n).padStart(2, '0');

const toDay = (y: number, m: number, d: number): Day =>
  `${y}-${two(m)}-${two(d)}`;

export function today(now = new Date()): Day {
  return toDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function dayInWords(day: Day): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The day on this phone's clock at a stored moment. */
export const momentInWords = (moment: string) =>
  dayInWords(today(new Date(moment)));

export function daysUntil(day: Day, from: Day = today()): number {
  const count = (value: Day) => {
    const [y, m, d] = value.split('-').map(Number);
    return Date.UTC(y, m - 1, d) / 86_400_000;
  };
  return count(day) - count(from);
}

/** Puts in the slashes while digits are typed: 04/02/2027. */
export function typedDate(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(part => part !== '')
    .join('/');
}

export const asTyped = (day: Day) => day.split('-').reverse().join('/');

/** null unless it is a full date that exists. */
export function parseTyped(text: string): Day | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) {
    return null;
  }
  const [d, m, y] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const exists =
    y >= 1900 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return exists ? toDay(y, m, d) : null;
}

/** "Expires in 7 days", for lists and the document's page. */
export function expiryInWords(expiry: Day, from: Day = today()): string {
  const days = daysUntil(expiry, from);
  if (days < 0) {
    return `Expired on ${dayInWords(expiry)}`;
  }
  if (days === 0) {
    return 'Expires today';
  }
  if (days <= 60) {
    return `Expires in ${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return `Expires ${dayInWords(expiry)}`;
}

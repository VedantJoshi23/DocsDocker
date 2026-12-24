import {
  daysUntil,
  dayInWords,
  expiryInWords,
  parseTyped,
  today,
  typedDate,
} from '../dates';

test('typing digits puts in the slashes', () => {
  expect(typedDate('0')).toBe('0');
  expect(typedDate('040')).toBe('04/0');
  expect(typedDate('04022027')).toBe('04/02/2027');
  expect(typedDate('04/02/20279')).toBe('04/02/2027');
  // Deleting over a slash must not get stuck.
  expect(typedDate('04/')).toBe('04');
});

test('only full dates that exist are accepted', () => {
  expect(parseTyped('04/02/2027')).toBe('2027-02-04');
  expect(parseTyped('29/02/2028')).toBe('2028-02-29');
  for (const wrong of [
    '29/02/2027',
    '31/04/2027',
    '00/01/2027',
    '04/02/27',
    '04/13/2027',
    '01/01/0027',
    '',
  ]) {
    expect(parseTyped(wrong)).toBeNull();
  }
});

test('days are counted on the calendar, not in hours', () => {
  expect(daysUntil('2027-01-01', '2026-12-24')).toBe(8);
  expect(daysUntil('2026-12-23', '2026-12-24')).toBe(-1);
  expect(today(new Date(2026, 11, 24, 23, 59))).toBe('2026-12-24');
});

test('expiry is said in plain words', () => {
  const from = '2026-12-24';
  expect(dayInWords('2027-02-04')).toBe('4 February 2027');
  expect(expiryInWords('2026-12-24', from)).toBe('Expires today');
  expect(expiryInWords('2026-12-25', from)).toBe('Expires in 1 day');
  expect(expiryInWords('2026-12-31', from)).toBe('Expires in 7 days');
  expect(expiryInWords('2028-02-04', from)).toBe('Expires 4 February 2028');
  expect(expiryInWords('2026-12-01', from)).toBe('Expired on 1 December 2026');
});

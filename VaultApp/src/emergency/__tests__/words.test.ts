import type { Card } from '../card';
import {
  ageInYears,
  helpMessage,
  linesToRead,
  phoneNumber,
  timeAgo,
} from '../words';

const NOW = new Date(2026, 11, 24, 10).getTime();
const fix = { latitude: 23.048, longitude: 72.545, accuracy: 8.4, time: NOW };
const card: Card = {
  id: 'p',
  owner: true,
  name: 'Asha Patel',
  born: '1965-12-25',
  blood: 'B+',
  allergies: 'Penicillin',
  illnesses: null,
  medicines: 'Metformin.',
  abha: '1234',
  home: '1 Test Road',
  wayThere: 'Blue gate',
  contacts: [
    { id: 'c', name: 'Ravi', relation: 'Son', phone: '+91 00000 00001' },
  ],
};
const nobody: Card = {
  ...card,
  born: null,
  blood: null,
  allergies: null,
  medicines: null,
  abha: null,
  home: null,
  wayThere: null,
  contacts: [],
};

beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

test('the age counts birthdays, not years', () => {
  expect(ageInYears('1965-12-25', '2026-12-24')).toBe(60);
  expect(ageInYears('1965-12-25', '2026-12-25')).toBe(61);
  expect(ageInYears('2024-02-29', '2025-02-28')).toBe(0);
});

test('the age of a position is said in words', () => {
  expect(timeAgo(0)).toBe('just now');
  expect(timeAgo(61_000)).toBe('1 minute ago');
  expect(timeAgo(59 * 60_000)).toBe('59 minutes ago');
  expect(timeAgo(2 * 3_600_000)).toBe('2 hours ago');
  expect(timeAgo(72 * 3_600_000)).toBe('3 days ago');
});

test('the lines to read out hold everything that is known', () => {
  expect(linesToRead(card, fix, NOW)).toEqual([
    'Asha Patel, 60. Blood group B+.',
    'Allergies: Penicillin. Medicines: Metformin.',
    'The phone is at latitude 23.04800, longitude 72.54500, within 8 m.',
    'Home: 1 Test Road. Blue gate.',
    'Another number to call: +91 00000 00001 (Ravi, Son).',
  ]);
  expect(linesToRead(nobody, null, NOW)).toEqual(['Asha Patel.']);
  expect(linesToRead(null, null, NOW)).toEqual([]);
});

test('an old position is never read out as the present one', () => {
  const lines = linesToRead(card, { ...fix, time: NOW - 11 * 60_000 }, NOW);
  expect(lines.join()).not.toContain('latitude');
});

test('the message says where, how exactly and when', () => {
  expect(helpMessage(card, { ...fix, time: NOW - 120_000 }, NOW)).toBe(
    [
      'SOS. Asha Patel needs help.',
      'The phone was here 2 minutes ago, within 8 m: https://maps.google.com/?q=23.04800,72.54500',
      'Blood group B+.',
      'Allergies: Penicillin.',
      'Medicines: Metformin.',
      'Home: 1 Test Road. Blue gate.',
    ].join('\n'),
  );
  expect(helpMessage(null, null, NOW)).toBe(
    'SOS. I need help.\nThe position is not known.',
  );
});

test('only full phone numbers are accepted', () => {
  expect(phoneNumber('+91 00000-00001')).toBe('+910000000001');
  expect(phoneNumber('(079) 0000 0001')).toBe('07900000001');
  for (const wrong of ['', '100', '12345', 'Ravi', '00000 0000x', '*121#']) {
    expect(phoneNumber(wrong)).toBeNull();
  }
});

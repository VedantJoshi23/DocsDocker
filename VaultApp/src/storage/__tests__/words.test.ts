import { newWords, problemWith, tidyWords } from '../words';

// The first published test phrase of the BIP39 standard.
const known = `${'abandon '.repeat(11)}about`;

beforeAll(() => {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => {
          into[i] = Math.floor(Math.random() * 256);
        });
        return into;
      },
    },
    configurable: true,
  });
});

test('new words are twelve, valid and different each time', () => {
  const words = newWords();
  expect(words.split(' ')).toHaveLength(12);
  expect(problemWith(words)).toBeNull();
  expect(newWords()).not.toBe(words);
});

test('typing them with capitals, commas and new lines is fine', () => {
  const messy = known.replace(/ /g, ', ').toUpperCase() + '\n';
  expect(tidyWords(messy)).toBe(known);
  expect(problemWith(messy)).toBeNull();
});

test('mistakes are explained', () => {
  expect(problemWith('abandn about')).toContain('“abandn” is not one');
  expect(problemWith('abandon about')).toContain('You have typed 2.');
  expect(problemWith('')).toContain('You have typed 0.');
  expect(problemWith('abandon '.repeat(12))).toContain(
    'not in the right order',
  );
});

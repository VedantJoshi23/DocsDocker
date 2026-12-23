import { keypadPages } from '../core/keypad';
import { numberTargets } from '../core/numbering';
import type { Command, Target } from '../core/types';

const targets = (count: number) =>
  numberTargets(
    Array.from(
      { length: count },
      (_, i): Target => ({
        id: `${i}`,
        label: `Item ${i}`,
        kicker: 'OPENING',
        run: () => {},
      }),
    ),
  );
const command = (phrase: string, label: string): Command => ({
  phrase,
  label,
  kicker: 'OPENING',
  run: () => {},
});
const submits = (pages: ReturnType<typeof keypadPages>) =>
  pages.map(p => p.groups.map(keys => keys.map(k => k.submit)));

it('always offers 1 to 9, even with fewer items', () => {
  expect(submits(keypadPages(targets(2), [], []))).toEqual([
    [[1, 2, 3, 4, 5, 6, 7, 8, 9]],
  ]);
});

it.each([
  [9, ['1–9']],
  [10, ['1–9', '10']],
  [17, ['1–9', '10–17']],
  [20, ['1–9', '10–18', '19–20']],
])('%d items need the pages %p', (count, names) =>
  expect(keypadPages(targets(count), [], []).map(p => p.name)).toEqual(names),
);

it('gives each named command one key, tabs before filters', () => {
  const pages = keypadPages(
    targets(1),
    [
      command('home', 'Home'),
      command('info', 'Info'),
      command('information', 'Info'),
    ],
    [command('all', 'All places')],
  );
  expect(pages[1].name).toBe('MORE');
  expect(submits(pages)[1]).toEqual([['home', 'info'], ['all']]);
  expect(pages[1].groups[1][0]).toMatchObject({
    text: 'ALL',
    spoken: 'All places',
  });
});

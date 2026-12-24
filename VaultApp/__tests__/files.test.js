import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';

/**
 * For './places' the app's bundler takes places.json before places.ts, while
 * these tests do the opposite. With both there, the app gets the wrong file and
 * no other test notices.
 */
test('no two files in a folder differ only in their ending', () => {
  const root = join(__dirname, '..', 'src');
  const names = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.(js|jsx|json|ts|tsx)$/.test(file))
    .map(file => join(parse(file).dir, parse(file).name).toLowerCase());
  expect(names.length).toBeGreaterThan(100);
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});

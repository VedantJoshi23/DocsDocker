import * as sqlite from '@op-engineering/op-sqlite';
import { madeAt, openStorage } from '../storage';

const { phone } = sqlite as unknown as {
  phone: { encrypts: boolean; files: Map<string, unknown> };
};
const vault = { name: 'vault', key: 'ab'.repeat(32) };

beforeEach(() => {
  phone.encrypts = true;
  phone.files.clear();
});

test('a vault keeps the day it was made', async () => {
  const first = await openStorage(vault);
  const made = await madeAt(first);
  expect(Math.abs(Date.now() - made.getTime())).toBeLessThan(5000);
  first.close();
  await expect(madeAt(first)).rejects.toThrow();
  expect(await madeAt(await openStorage(vault))).toEqual(made);
});

test('a wrong key is refused and harms nothing', async () => {
  const made = await madeAt(await openStorage(vault));
  await expect(openStorage({ ...vault, key: 'cd'.repeat(32) })).rejects.toThrow(
    'not a database',
  );
  expect(await madeAt(await openStorage(vault))).toEqual(made);
});

test('a build that cannot encrypt writes nothing', async () => {
  phone.encrypts = false;
  await expect(openStorage(vault)).rejects.toThrow('cannot encrypt');
  expect(phone.files.size).toBe(0);
});

test('anything but a full key is refused', async () => {
  for (const key of ['', 'ab', 'ab'.repeat(33), "' OR 1"]) {
    await expect(openStorage({ ...vault, key })).rejects.toThrow('Not a key');
  }
  expect(phone.files.size).toBe(0);
});

test('a vault from a newer app is left alone', async () => {
  const newer = await openStorage(vault);
  await newer.execute('PRAGMA user_version = 99');
  await expect(openStorage(vault)).rejects.toThrow('newer version');
  const { rows } = await newer.execute('PRAGMA user_version');
  expect(rows[0].user_version).toBe(99);
});

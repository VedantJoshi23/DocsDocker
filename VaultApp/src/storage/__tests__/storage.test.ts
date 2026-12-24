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

test('the database itself refuses to delete or change what is stored', async () => {
  const storage = await openStorage(vault);
  await storage.execute(
    `INSERT INTO document VALUES
       ('d', 'Passport', 'identity', NULL, NULL, '2027-02-04', 'x', 'x', NULL, NULL)`,
  );
  await storage.execute(
    `INSERT INTO file VALUES ('f', 'd', 'x', NULL, NULL, 'pdf', '', 1, x'00')`,
  );
  for (const sql of [
    'DELETE FROM file',
    'DELETE FROM document',
    "UPDATE file SET data = x'01'",
  ]) {
    await expect(storage.execute(sql)).rejects.toThrow(/deleted|changed/);
  }
  await expect(
    storage.execute("UPDATE document SET expiry = '4 Feb 2027'"),
  ).rejects.toThrow('CHECK');
});

test('a vault from the first version keeps its day and gains the new tables', async () => {
  const first = await openStorage(vault);
  const made = await madeAt(first);
  for (const sql of [
    'DROP TABLE file',
    'DROP TABLE document',
    'DROP TABLE contact',
    'DROP TABLE note',
    'DROP TABLE person',
    'DROP TABLE place',
    'DROP TABLE setting',
    'DROP TABLE sync',
    'DROP TABLE sync_row',
    'DROP TABLE outbox',
    'DROP TABLE waiting_file',
    'DROP TABLE relative',
    'DROP TABLE helped',
    'DROP TABLE family_vault',
    'DROP TABLE deleted',
    'DROP TABLE to_erase',
    'PRAGMA user_version = 1',
  ]) {
    await first.execute(sql);
  }
  const again = await openStorage(vault);
  expect(await madeAt(again)).toEqual(made);
  const { rows } = await again.execute('SELECT count(*) AS n FROM document');
  expect(rows[0].n).toBe(0);
});

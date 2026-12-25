/** Two phones and a server, all made up. The server is as strict as 1-sync.sql. */
import * as sqlite from '@op-engineering/op-sqlite';
import { openStorage, type Storage } from '../../storage/storage';
import { newWords } from '../../storage/words';
import { exchange, howMuchIsLeft, keepAccount } from '../exchange';
import { keyOfWords, lock, newKeys, unlock, type Keys } from '../lockbox';
import type { SentChange, StoredChange } from '../server';

const ACCOUNT = '11111111-1111-4111-8111-111111111111';
const server = {
  changes: [] as StoredChange[],
  files: new Map<string, { data: Uint8Array; key: string }>(),
  access: 'good',
  offline: false,
  /** The next answer gets lost after the server has done its work. */
  loseAnswer: false,
  asked: [] as string[],
};
const mockServer = server;

jest.mock('../../native/NativeVaultSync', () => ({
  __esModule: true,
  default: {
    server: () => ({ url: 'https://example.test', key: 'k' }),
    send: async (
      data: ArrayBuffer,
      key: string,
      path: string,
      session: string,
    ) => {
      if (mockServer.offline) {
        throw Object.assign(new Error(), { code: 'offline' });
      }
      if (session !== mockServer.access) {
        return 403;
      }
      if (mockServer.files.has(path)) {
        return 409;
      }
      mockServer.files.set(path, { key, data: new Uint8Array(data).slice() });
      return 200;
    },
    receive: async (path: string, key: string, session: string) => {
      const file = mockServer.files.get(path);
      if (session !== mockServer.access) {
        return 403;
      }
      if (!file) {
        return 404;
      }
      if (file.key !== key) {
        throw Object.assign(new Error(), { code: 'damaged' });
      }
      (globalThis as any).got = file.data.slice().buffer;
      return 200;
    },
    received: () => (globalThis as any).got,
  },
}));

const reply = (status: number, answer: unknown = null) => ({
  ok: status < 300,
  status,
  text: async () => (answer === null ? '' : JSON.stringify(answer)),
});

beforeEach(() => {
  Object.assign(server, {
    changes: [],
    access: 'good',
    offline: false,
    loseAnswer: false,
    asked: [],
  });
  server.files.clear();
  (
    sqlite as unknown as { phone: { files: Map<string, unknown> } }
  ).phone.files.clear();
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => (into[i] = Math.floor(Math.random() * 256)));
        return into;
      },
    },
    configurable: true,
  });
  globalThis.fetch = jest.fn(async (url: string, init: any) => {
    const path = url.replace('https://example.test/', '');
    server.asked.push(path);
    if (server.offline) {
      throw new TypeError('Network request failed');
    }
    if (path.startsWith('auth/v1/user')) {
      return init.headers.Authorization === `Bearer ${server.access}`
        ? reply(200, {})
        : reply(403, { error_code: 'bad_jwt' });
    }
    if (path.startsWith('auth/v1/token')) {
      const { refresh_token } = JSON.parse(init.body);
      if (refresh_token !== 'refresh') {
        return reply(400, {});
      }
      server.access = 'renewed';
      return reply(200, {
        access_token: 'renewed',
        refresh_token: 'refresh',
        expires_in: 3600,
        user: { id: ACCOUNT },
      });
    }
    if (init.headers.Authorization !== `Bearer ${server.access}`) {
      return reply(401, { code: 'PGRST301' });
    }
    if (init.method === 'POST') {
      for (const change of JSON.parse(init.body) as SentChange[]) {
        if (!server.changes.some(c => c.id === change.id)) {
          server.changes.push({ ...change, seq: server.changes.length + 1 });
        }
      }
      if (server.loseAnswer) {
        server.loseAnswer = false;
        throw new TypeError('Network request failed');
      }
      return reply(201);
    }
    const after = Number(/seq=gt\.(\d+)/.exec(path)![1]);
    const limit = Number(/limit=(\d+)/.exec(path)![1]);
    return reply(
      200,
      server.changes.filter(c => c.seq > after).slice(0, limit),
    );
  }) as unknown as typeof fetch;
});

const hex = (n: number) => String(n).padStart(32, '0');
const at = (minute: number) =>
  `2026-12-24T10:${String(minute).padStart(2, '0')}:00.000Z`;

let keys: Keys;
let vaults = 0;
async function newPhone(until = Date.now() + 3_600_000): Promise<Storage> {
  const name = `v${++vaults}`;
  const storage = await openStorage({ name, key: 'ab'.repeat(32) });
  await keepAccount(storage, 'asha@example.test', keys, {
    access: 'good',
    refresh: 'refresh',
    until,
    account: ACCOUNT,
  });
  return storage;
}
beforeEach(() => {
  keys = newKeys();
});

const addPerson = (s: Storage, id: string, name: string, owner = 1) =>
  s.execute(
    `INSERT INTO person (id, is_owner, name, abha, added_at, changed_at)
     VALUES (?, ?, ?, '12-3456', ?, ?)`,
    [id, owner, name, at(0), at(0)],
  );
const rename = (s: Storage, id: string, name: string, minute: number) =>
  s.execute('UPDATE person SET name = ?, changed_at = ? WHERE id = ?', [
    name,
    at(minute),
    id,
  ]);
const addDocument = async (s: Storage, id: string, bytes: number[]) => {
  await s.execute(
    `INSERT INTO document (id, title, category, added_at, changed_at)
     VALUES (?, 'Licence', 'vehicle', ?, ?)`,
    [id, at(1), at(1)],
  );
  await s.execute(
    `INSERT INTO file VALUES (?, ?, ?, 'DigiLocker', 'ગુજરાત.pdf', 'pdf', '', ?, ?)`,
    [id, id, at(1), bytes.length, new Uint8Array(bytes)],
  );
};
/** Everything a person could see, in a form that can be compared. */
async function everything(s: Storage) {
  const all: unknown[] = [];
  for (const table of [
    'person',
    'place',
    'document',
    'contact',
    'note',
    'file',
  ]) {
    all.push(
      (await s.execute(`SELECT * FROM ${table} ORDER BY id`)).rows.map(row => ({
        ...row,
        ...(row.data
          ? { data: Array.from(new Uint8Array(row.data as ArrayBuffer)) }
          : {}),
      })),
    );
  }
  return all;
}
const nameOf = async (s: Storage, id: string) =>
  (await s.execute('SELECT name FROM person WHERE id = ?', [id])).rows[0].name;

test('a second phone gets everything, and the server can read none of it', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha Patel');
  await addDocument(a, hex(2), [1, 2, 3]);
  await a.execute(
    `INSERT INTO contact (id, person_id, name, phone, added_at, changed_at)
     VALUES (?, ?, 'Ravi', '0000000009', ?, ?)`,
    [hex(3), hex(1), at(2), at(2)],
  );
  await a.execute(
    `INSERT INTO note (id, person_id, section, label, value, added_at, changed_at)
     VALUES (?, ?, 'identity', 'PAN', 'ABCDE1234F', ?, ?)`,
    [hex(4), hex(1), at(2), at(2)],
  );
  await exchange(a);
  expect(await howMuchIsLeft(a)).toEqual({
    toSend: 0,
    toFetch: 0,
    toErase: 0,
  });
  expect(await exchange(b)).toMatchObject({ changed: true, unreadable: 0 });
  expect(await everything(b)).toEqual(await everything(a));

  const seen = JSON.stringify([server.changes, server.asked]);
  for (const word of ['Asha', 'Licence', 'Ravi', 'ABCDE', 'person', 'note']) {
    expect(seen).not.toContain(word);
  }
  // With the relatives' key alone, neither the ABHA number nor a note opens.
  for (const change of server.changes) {
    const label = `${ACCOUNT} ${change.id} body`;
    const open = JSON.stringify(unlock(change.body, keys.shared, label));
    expect(open).not.toMatch(/12-3456|ABCDE|PAN/);
  }
});

test('changes go both ways, and nothing is sent twice', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha');
  await exchange(a);
  await exchange(b);
  await rename(b, hex(1), 'Asha Patel', 5);
  await exchange(b);
  await exchange(a);
  expect(await nameOf(a, hex(1))).toBe('Asha Patel');
  const sent = server.changes.length;
  await exchange(a);
  await exchange(b);
  expect(server.changes).toHaveLength(sent);
});

test('both phones agree after changing the same thing, even with a wrong clock', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha');
  await exchange(a);
  await exchange(b);
  await rename(a, hex(1), 'From a', 7);
  await rename(b, hex(1), 'From b', 6);
  await exchange(a);
  await exchange(b);
  await exchange(a);
  expect(await nameOf(a, hex(1))).toBe('From a');
  expect(await nameOf(b, hex(1))).toBe('From a');
  // Both versions are on the server.
  expect(server.changes).toHaveLength(3);
  // A later change wins although this phone's clock is behind.
  await rename(b, hex(1), 'Later', 1);
  await exchange(b);
  await exchange(a);
  expect(await nameOf(a, hex(1))).toBe('Later');
});

test('a change made between sending and fetching is not lost', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha');
  await exchange(a);
  await exchange(b);
  await rename(a, hex(1), 'From a', 5);
  await exchange(a);
  const real = globalThis.fetch;
  let done = false;
  globalThis.fetch = jest.fn(async (url: string, init: any) => {
    if (!done && init.method === 'GET') {
      done = true;
      await rename(b, hex(1), 'Meanwhile', 9);
    }
    return real(url, init);
  }) as unknown as typeof fetch;
  await exchange(b);
  await exchange(b);
  await exchange(a);
  expect(await nameOf(a, hex(1))).toBe('Meanwhile');
  expect(await nameOf(b, hex(1))).toBe('Meanwhile');
});

test('lost answers and lost networks do no harm', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha');
  await addDocument(a, hex(2), [1, 2, 3]);
  server.loseAnswer = true;
  await expect(exchange(a)).rejects.toMatchObject({ trouble: 'offline' });
  server.offline = true;
  await expect(exchange(a)).rejects.toMatchObject({ trouble: 'offline' });
  server.offline = false;
  await exchange(a);
  await exchange(b);
  expect(server.changes).toHaveLength(3);
  expect(await everything(b)).toEqual(await everything(a));
});

test('a sign-in that has run out is renewed, and an ended one is reported', async () => {
  const a = await newPhone(Date.now() - 1);
  await addPerson(a, hex(1), 'Asha');
  await exchange(a);
  expect(server.changes).toHaveLength(1);
  // Refused by the server although it looks fresh here.
  server.access = 'other';
  await exchange(a);
  await a.execute(
    `UPDATE sync SET session = json_set(session, '$.refresh', 'ended', '$.until', 0)`,
  );
  await expect(exchange(a)).rejects.toMatchObject({ trouble: 'signedOut' });
  await rename(a, hex(1), 'Still noted', 3);
  expect((await howMuchIsLeft(a)).toSend).toBe(1);
});

test('a joining phone keeps its own things, and takes the owner from the account', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(5), 'Asha');
  await exchange(a);
  await addPerson(b, hex(1), 'Asha on the new phone');
  await b.execute(
    `INSERT INTO contact (id, person_id, name, phone, added_at, changed_at)
     VALUES (?, ?, 'Ravi', '0000000009', ?, ?)`,
    [hex(3), hex(1), at(2), at(2)],
  );
  await addDocument(b, hex(2), [4, 5]);
  await exchange(b);
  await exchange(a);
  expect(await everything(a)).toEqual(await everything(b));
  const { rows } = await a.execute(
    `SELECT p.id, c.name FROM person p JOIN contact c ON c.person_id = p.id
     WHERE is_owner = 1`,
  );
  expect(rows).toEqual([{ id: hex(5), name: 'Ravi' }]);
});

test('two owners noted down at the same time become one, the same everywhere', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await exchange(a);
  await exchange(b);
  await addPerson(a, hex(5), 'On a');
  await addPerson(b, hex(1), 'On b');
  await a.execute(
    `INSERT INTO contact (id, person_id, name, phone, added_at, changed_at)
     VALUES (?, ?, 'Ravi', '0000000009', ?, ?)`,
    [hex(3), hex(5), at(2), at(2)],
  );
  for (const phone of [a, b, a, b, a]) {
    await exchange(phone);
  }
  for (const phone of [a, b]) {
    const { rows } = await phone.execute(
      `SELECT p.id, c.name FROM person p JOIN contact c ON c.person_id = p.id
       WHERE is_owner = 1`,
    );
    expect(rows).toEqual([{ id: hex(1), name: 'Ravi' }]);
  }
  const sent = server.changes.length;
  await exchange(a);
  await exchange(b);
  expect(server.changes).toHaveLength(sent);
});

test('what was taken out before sending never leaves the phone', async () => {
  const a = await newPhone();
  await addPerson(a, hex(1), 'Asha');
  await exchange(a);
  await a.execute(
    `INSERT INTO contact (id, person_id, name, phone, added_at, changed_at)
     VALUES (?, ?, 'By mistake', '0000000009', ?, ?)`,
    [hex(3), hex(1), at(2), at(2)],
  );
  await a.execute(
    `UPDATE contact SET name = '', phone = '', changed_at = ?, removed_at = ?`,
    [at(3), at(3)],
  );
  const { rows } = await a.execute('SELECT data FROM outbox');
  expect(rows).toHaveLength(1);
  expect(rows[0].data).not.toContain('mistake');
});

test('a damaged entry is skipped and counted; one from a newer app waits', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addPerson(a, hex(1), 'Asha');
  await addPerson(a, hex(2), 'Ravi', 0);
  await exchange(a);
  // The server cannot pass one entry off as another.
  server.changes[0].body = server.changes[1].body;
  expect((await exchange(b)).unreadable).toBe(1);
  const id = hex(9);
  server.changes.push({
    id,
    seq: server.changes.length + 1,
    body: lock({ v: 4 }, keys.shared, `${ACCOUNT} ${id} body`),
    secret: null,
  });
  await expect(exchange(b)).rejects.toThrow();
  const { rows } = await b.execute('SELECT seen FROM sync');
  expect(rows[0].seen).toBe(server.changes.length - 1);
});

test('a missing file does not hold up the others', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  await addDocument(a, hex(1), [1]);
  await addDocument(a, hex(2), [2]);
  await exchange(a);
  const path = `${ACCOUNT}/${hex(1)}`;
  const file = server.files.get(path)!;
  server.files.delete(path);
  await expect(exchange(b)).rejects.toMatchObject({ trouble: 'other' });
  expect((await howMuchIsLeft(b)).toFetch).toBe(1);
  expect((await b.execute('SELECT id FROM file')).rows).toEqual([
    { id: hex(2) },
  ]);
  server.files.set(path, file);
  await exchange(b);
  expect(await everything(b)).toEqual(await everything(a));
});

test('more than one page arrives whole', async () => {
  const [a, b] = [await newPhone(), await newPhone()];
  for (let i = 1; i <= 230; i++) {
    await addPerson(a, hex(i), `Person ${i}`, 0);
  }
  await exchange(a);
  await exchange(b);
  expect(await everything(b)).toEqual(await everything(a));
});

test('the 12 words open the account, and no others do', () => {
  const words = newWords();
  const key = keyOfWords(words, ACCOUNT);
  const text = lock(keys, key, 'lock');
  expect(unlock(text, keyOfWords(words, ACCOUNT), 'lock')).toEqual(keys);
  expect(() => unlock(text, keyOfWords(newWords(), ACCOUNT), 'lock')).toThrow();
  expect(() => unlock(text, key, 'other')).toThrow();
  expect(keyOfWords(words, 'another account')).not.toBe(key);
  expect(text).not.toBe(lock(keys, key, 'lock'));
  // Every script survives, whatever text tools the phone has.
  const name = 'આશા पटेल 👪 "\\\n';
  expect(unlock(lock({ name }, key, 'x'), key, 'x')).toEqual({ name });
});

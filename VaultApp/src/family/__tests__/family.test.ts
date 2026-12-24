/** A family of made-up phones, against the real rules of the server. */
import * as sqlite from '@op-engineering/op-sqlite';
import { base64 } from '@scure/base';
import native from '../../native/NativeVaultSync';
import { openStorage, type Storage } from '../../storage/storage';
import { newWords } from '../../storage/words';
import { deleteForever } from '../../sync/changes';
import {
  exchange,
  howMuchIsLeft,
  keepAccount,
  readIdentity,
  type Shelf,
} from '../../sync/exchange';
import { lock, newKeys, toHex, unlock, type Keys } from '../../sync/lockbox';
import { writeLetter } from '../../sync/letter';
import { codeOf, readCode } from '../code';
import {
  addRelative,
  endRelative,
  readHelp,
  readRelatives,
  setNominee,
} from '../relatives';

jest.mock('../../native/NativeVaultSync', () => {
  const server = require('../../../server/forTests').startServer();
  return { __esModule: true, default: server.native, server };
});
const { server } = jest.requireMock('../../native/NativeVaultSync');
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone.files;

const hex = (n: number) => String(n).padStart(32, '0');
const at = (minute: number) =>
  `2026-12-24T10:${String(minute).padStart(2, '0')}:00.000Z`;

interface Somebody {
  account: string;
  name: string;
  words: string;
  keys: Keys;
}
interface Phone extends Somebody {
  storage: Storage;
  shelf: Shelf;
  vaultOf: (owner: Somebody) => Promise<Storage>;
}

const somebody = (n: number, name: string): Somebody => ({
  account: `${String(n).repeat(8)}-1111-4111-8111-111111111111`,
  name,
  words: newWords(),
  keys: newKeys(),
});

let count = 0;
async function newPhone(who: Somebody): Promise<Phone> {
  const storage = await openStorage({
    name: `phone-${++count}`,
    key: 'ab'.repeat(32),
  });
  await keepAccount(storage, 'x', who.keys, {
    access: who.account,
    refresh: who.account,
    until: Date.now() + 3_600_000,
    account: who.account,
  });
  await storage.execute("INSERT INTO setting VALUES ('recovery_words', ?)", [
    who.words,
  ]);
  const open = new Map<string, Promise<Storage>>();
  const shelf: Shelf = {
    open: vault => {
      open.set(vault.name, open.get(vault.name) ?? openStorage(vault, true));
      return open.get(vault.name)!;
    },
    drop: async vault => (await shelf.open(vault)).delete(),
  };
  return {
    ...who,
    storage,
    shelf,
    vaultOf: async owner => {
      const { rows } = await storage.execute(
        'SELECT file, key FROM family_vault WHERE account = ?',
        [owner.account],
      );
      if (rows.length === 0) {
        throw new Error(`No vault of ${owner.name}`);
      }
      return shelf.open({
        name: String(rows[0].file),
        key: String(rows[0].key),
      });
    },
  };
}
const go = (phone: Phone) => exchange(phone.storage, phone.shelf);

const addOwner = (s: Storage, id: string, name: string) =>
  s.execute(
    `INSERT INTO person (id, is_owner, name, abha, blood, added_at, changed_at)
     VALUES (?, 1, ?, '12-3456-7890-1234', 'O+', ?, ?)`,
    [id, name, at(0), at(0)],
  );
async function addDocument(s: Storage, id: string, title: string, when = 1) {
  await s.execute(
    `INSERT INTO document (id, title, category, added_at, changed_at)
     VALUES (?, ?, 'vehicle', ?, ?)`,
    [id, title, at(when), at(when)],
  );
  await s.execute(
    "INSERT INTO file VALUES (?, ?, ?, NULL, NULL, 'pdf', '', 2, ?)",
    [id, id, at(when), new Uint8Array([Number(id), 7])],
  );
}
const addNote = (s: Storage, id: string, person: string) =>
  s.execute(
    `INSERT INTO note (id, person_id, section, label, value, added_at, changed_at)
     VALUES (?, ?, 'identity', 'PAN', 'ABCDE1234F', ?, ?)`,
    [id, person, at(1), at(1)],
  );
const addContact = (s: Storage, id: string, person: string) =>
  s.execute(
    `INSERT INTO contact (id, person_id, name, phone, added_at, changed_at)
     VALUES (?, ?, 'Meera', '0000000009', ?, ?)`,
    [id, person, at(1), at(1)],
  );
const titles = async (s: Storage) =>
  (
    await s.execute(
      `SELECT d.title FROM document d JOIN file f ON f.document_id = d.id
       ORDER BY d.title`,
    )
  ).rows.map(r => r.title);
const codeOn = async (phone: Phone) =>
  codeOf(
    (await readIdentity(phone.storage, phone.account))!,
    phone.account,
    phone.name,
  );
const letIn = async (owner: Phone, relative: Phone) =>
  addRelative(owner.storage, readCode(await codeOn(relative))!);

let asha: Phone;
let ravi: Phone;
let ashasWords: Somebody;

beforeAll(async () => {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => (into[i] = Math.floor(Math.random() * 256)));
        return into;
      },
    },
    configurable: true,
  });
  await server.runScript('2-family.sql');
  globalThis.fetch = server.fetch;
}, 30_000);
afterAll(() => server.stop());

beforeEach(async () => {
  disk.clear();
  ashasWords = somebody(1, 'Asha Patel');
  const other = somebody(2, 'રવિ Patel');
  Object.assign(server.people, {
    asha: ashasWords.account,
    ravi: other.account,
    meera: somebody(3, '').account,
  });
  await server.startAgain();
  for (const id of Object.values(server.people)) {
    await server.sql('insert into account (id, lock) values ($1, $2)', [
      id,
      'x'.repeat(50),
    ]);
  }
  asha = await newPhone(ashasWords);
  ravi = await newPhone(other);
  await addOwner(asha.storage, hex(1), asha.name);
  await addDocument(asha.storage, hex(2), 'Licence');
  await addContact(asha.storage, hex(3), hex(1));
  await addNote(asha.storage, hex(4), hex(1));
  await addOwner(ravi.storage, hex(1), ravi.name);
  await addDocument(ravi.storage, hex(2), 'Passport of Ravi');
  await go(asha);
  await go(ravi);
});

test('a code says who somebody is, and nothing that opens a vault', async () => {
  const code = await codeOn(ravi);
  const me = (await readIdentity(ravi.storage, ravi.account))!;
  expect(readCode(code)).toEqual({
    account: ravi.account,
    name: 'રવિ Patel',
    sign: native!.signKey(me.sign),
    box: native!.boxKey(me.box),
    invite: me.invite,
  });
  for (const secret of [me.sign, me.box, ravi.keys.shared, ravi.keys.own]) {
    expect(toHex(base64.decode(code.slice(7)))).not.toContain(secret);
  }
  for (const other of ['', 'https://example.test', 'VAULT1:', 'VAULT1:!']) {
    expect(readCode(other)).toBeNull();
  }
  expect(readCode(code.slice(0, 60))).toBeNull();
});

test('a relative sees documents and emergency details, but not ID details', async () => {
  await letIn(asha, ravi);
  await go(asha);
  expect(await go(ravi)).toMatchObject({
    changed: true,
    unreadable: 0,
    family: true,
    gone: [],
  });
  const vault = await ravi.vaultOf(asha);
  expect(await titles(vault)).toEqual(['Licence']);
  const { rows } = await vault.execute(
    'SELECT hex(f.data) AS data, p.name, p.abha, c.phone FROM file f, person p, contact c',
  );
  expect(rows).toEqual([
    { data: '0207', name: 'Asha Patel', abha: '1234', phone: '0000000009' },
  ]);
  expect((await vault.execute('SELECT * FROM note')).rows).toEqual([]);
  const { rows: state } = await vault.execute('SELECT keys FROM sync');
  expect(state[0].keys).not.toContain(asha.keys.own);
  // The two vaults stay apart, and it does not work the other way round.
  expect(await titles(ravi.storage)).toEqual(['Passport of Ravi']);
  await go(asha);
  await expect(asha.vaultOf(ravi)).rejects.toThrow();

  // New documents arrive by themselves, and nothing is sent back.
  await addDocument(asha.storage, hex(5), 'Insurance');
  await go(asha);
  await go(ravi);
  expect(await titles(vault)).toEqual(['Insurance', 'Licence']);
  const { rows: outbox } = await vault.execute('SELECT * FROM outbox');
  expect(outbox).toEqual([]);
});

test('both can share with each other, and on all their phones', async () => {
  const second = await newPhone(ashasWords);
  await go(second);
  await letIn(asha, ravi);
  await letIn(ravi, asha);
  await go(asha);
  await go(ravi);
  await go(asha);
  await go(second);
  for (const phone of [asha, second]) {
    expect(await titles(await phone.vaultOf(ravi))).toEqual([
      'Passport of Ravi',
    ]);
    expect(await readRelatives(phone.storage)).toMatchObject([
      { name: 'રવિ Patel', nominee: false },
    ]);
  }
});

test('what another phone sent before it knew of the sharing gets there too', async () => {
  const second = await newPhone(ashasWords);
  await go(second);
  // Sent unsigned, and not yet seen by the first phone.
  await addDocument(second.storage, hex(6), 'From the second phone', 6);
  await go(second);
  await letIn(asha, ravi);
  await go(asha);
  // Not sent at all yet, when the server already wants signatures.
  await addDocument(second.storage, hex(7), 'Later', 7);
  expect((await go(second)).unreadable).toBe(0);
  expect((await go(asha)).unreadable).toBe(0);
  await go(ravi);
  const all = ['From the second phone', 'Later', 'Licence'];
  expect(await titles(await ravi.vaultOf(asha))).toEqual(all);
  expect(await titles(asha.storage)).toEqual(all);
  expect(await titles(second.storage)).toEqual(all);
  // A new phone of hers reads it all, the old and the signed.
  const third = await newPhone(ashasWords);
  expect((await go(third)).unreadable).toBe(0);
  expect(await titles(third.storage)).toEqual(all);
});

test('when sharing ends, the vault leaves the phone of the relative', async () => {
  await letIn(asha, ravi);
  await go(asha);
  await go(ravi);
  const { rows } = await ravi.storage.execute('SELECT file FROM family_vault');
  const file = `${rows[0].file}.db`;
  expect(disk.has(file)).toBe(true);
  await endRelative(asha.storage, ravi.account);
  await go(asha);
  expect(await readRelatives(asha.storage)).toEqual([]);
  expect((await go(ravi)).gone).toEqual(['Asha Patel']);
  expect(disk.has(file)).toBe(false);
  expect(await titles(ravi.storage)).toEqual(['Passport of Ravi']);
  // It can start again.
  await letIn(asha, ravi);
  await go(asha);
  await go(ravi);
  expect(await titles(await ravi.vaultOf(asha))).toEqual(['Licence']);
});

test('a nominee sees everything, adds and changes, and the owner sees what', async () => {
  await letIn(asha, ravi);
  await go(asha);
  await go(ravi);
  await setNominee(asha.storage, ravi.account, true);
  await go(asha);
  expect((await go(ravi)).gone).toEqual([]);
  const vault = await ravi.vaultOf(asha);
  expect((await vault.execute('SELECT value FROM note')).rows).toEqual([
    { value: 'ABCDE1234F' },
  ]);
  await addDocument(vault, hex(8), 'Added by Ravi', 8);
  await vault.execute(
    "UPDATE person SET blood = 'AB-', changed_at = ? WHERE id = ?",
    [at(9), hex(1)],
  );
  await go(ravi);
  expect((await go(asha)).unreadable).toBe(0);
  expect(await titles(asha.storage)).toEqual(['Added by Ravi', 'Licence']);
  const { rows } = await asha.storage.execute(
    'SELECT blood, abha, is_owner FROM person',
  );
  expect(rows).toEqual([
    { blood: 'AB-', abha: '12-3456-7890-1234', is_owner: 1 },
  ]);
  expect((await readHelp(asha.storage, ravi.account)).map(h => h.what)).toEqual(
    [
      'Asha Patel: emergency details',
      'Added by Ravi: the document itself',
      'Added by Ravi: details',
    ],
  );
  // What she changes reaches the nominee, who sends nothing twice.
  const sent = await server.sql('select count(*) from change');
  await go(ravi);
  await go(asha);
  expect(await server.sql('select count(*) from change')).toEqual(sent);

  // Withdrawn: the ID details leave the phone, and nothing more is taken.
  await setNominee(asha.storage, ravi.account, false);
  await go(asha);
  await addDocument(vault, hex(9), 'Too late', 10);
  await go(ravi);
  const after = await ravi.vaultOf(asha);
  expect((await after.execute('SELECT * FROM note')).rows).toEqual([]);
  expect(await titles(after)).toEqual(['Added by Ravi', 'Licence']);
  await go(asha);
  expect(await titles(asha.storage)).toEqual(['Added by Ravi', 'Licence']);
  // Every phone comes to the same, also one that reads it all afterwards.
  const second = await newPhone(ashasWords);
  expect((await go(second)).unreadable).toBe(0);
  expect(await titles(second.storage)).toEqual(['Added by Ravi', 'Licence']);
});

/** Puts something into a list past all the rules, as only the server could. */
const slipIn = (
  owner: Somebody,
  by: string | null,
  body: string,
  id: string,
  sig: string,
  secret: string | null = null,
) =>
  server
    .sql(
      `with next as (select max(seq) + 1 as seq from change where account = $1)
     insert into change (account, id, body, secret, sig) values ($1, $2, $3, $4, $5)`,
      [owner.account, id, body, secret, sig],
    )
    .then(() =>
      server.sql('update change set author = $1 where id = $2', [by, id]),
    );

test('even with the help of the server, a relative cannot write', async () => {
  await letIn(asha, ravi);
  await go(asha);
  await go(ravi);
  const raviSigns = (await readIdentity(ravi.storage, ravi.account))!.sign;
  const forge = async (
    n: number,
    by: string | null,
    data: object,
    tbl = 'document',
    row = hex(2),
  ) => {
    const label = `${asha.account} ${hex(n)} body`;
    // The relative does have this key.
    const body = lock(
      { v: 2, tbl, row, rev: 99, at: at(50), data },
      asha.keys.shared,
      label,
    );
    const sig = native!.sign(
      raviSigns,
      `vault change 1 ${asha.account} ${hex(n)} ${body}`,
    );
    await slipIn(asha, by, body, hex(n), sig);
  };
  const forged = {
    title: 'Forged',
    category: 'vehicle',
    added_at: at(1),
    changed_at: at(1),
  };
  await forge(90, null, forged);
  await forge(91, ravi.account, forged);
  expect((await go(asha)).unreadable).toBe(2);
  expect(await titles(asha.storage)).toEqual(['Licence']);

  // As nominee, documents are fine, but not the list of relatives or a new person.
  await setNominee(asha.storage, ravi.account, true);
  await go(asha);
  const grant = {
    account: 'x',
    sign_key: 'x',
    nominee: 1,
    added_at: at(1),
    changed_at: at(1),
  };
  await forge(92, ravi.account, grant, 'relative', hex(70));
  await forge(
    93,
    ravi.account,
    { is_owner: 0, name: 'Nobody', added_at: at(1), changed_at: at(1) },
    'person',
    hex(71),
  );
  // Something that does not fit the storage must not stop the exchange.
  await forge(94, ravi.account, { title: null }, 'document', hex(72));
  expect((await go(asha)).unreadable).toBe(3);
  expect(await readRelatives(asha.storage)).toHaveLength(1);
  const { rows } = await asha.storage.execute('SELECT name FROM person');
  expect(rows).toEqual([{ name: 'Asha Patel' }]);
  await forge(95, ravi.account, { ...forged, title: 'Renamed' });
  expect((await go(asha)).unreadable).toBe(0);
  expect(await titles(asha.storage)).toEqual(['Renamed']);
});

test('the server cannot leave out the second part or write a letter', async () => {
  await letIn(asha, ravi);
  await go(asha);
  await server.sql(
    'update change set secret = null where sig is not null and secret is not null',
  );
  // Her details, her line and the permission, all signed with a second part.
  const second = await newPhone(ashasWords);
  expect((await go(second)).unreadable).toBe(3);

  // The server learns her public key from her letters, but not her invite.
  const [{ letter }] = await server.sql('select letter from share');
  const [box] = letter.split('.');
  const me = { sign: '01'.repeat(32), box: '02'.repeat(32), invite: '' };
  const place = {
    owner: ravi.account,
    relative: asha.account,
    id: hex(60),
    nominee: false,
  };
  const write = (invite: string) =>
    writeLetter(me, { box, invite }, place, 'Forged', newKeys());
  const post = (text: string) =>
    server.sql(
      `insert into share (owner, id, relative, nominee, letter)
       values ($1, $2, $3, false, $4)
       on conflict (owner, id) do update set letter = excluded.letter`,
      [place.owner, place.id, place.relative, text],
    );
  await post(write('00'.repeat(16)));
  expect((await go(asha)).unreadable).toBe(1);
  await expect(asha.vaultOf(ravi)).rejects.toThrow();
  // With the invite it would have worked, so it is the invite that stops it.
  const { invite } = (await readIdentity(asha.storage, asha.account))!;
  await post(write(invite));
  await go(asha);
  await asha.vaultOf(ravi);
});

/** What the server has about one document, as somebody with all keys reads it. */
async function leftOnServer(owner: Somebody, id: string) {
  const { sql, files } = server;
  const rows = await sql('select id, body from change where account = $1', [
    owner.account,
  ]);
  const about = rows
    .map((row: { id: string; body: string }) =>
      unlock<{ v: number; tbl: string; row: string; data: object }>(
        row.body,
        owner.keys.shared,
        `${owner.account} ${row.id} body`,
      ),
    )
    .filter((entry: object) => JSON.stringify(entry).includes(id));
  return {
    entries: about.map((e: { v: number; tbl: string }) => `${e.tbl} ${e.v}`),
    files: [...files.keys()].filter(name => name === `${owner.account}/${id}`),
  };
}
const addVersion = (s: Storage, id: string, document: string, when: number) =>
  s.execute("INSERT INTO file VALUES (?, ?, ?, NULL, NULL, 'pdf', '', 2, ?)", [
    id,
    document,
    at(when),
    new Uint8Array([Number(id), 7]),
  ]);

// This one first: it runs the script that the others need.
test('a deleted document leaves all phones, and the server once it can', async () => {
  const second = await newPhone(ashasWords);
  await go(second);
  await addVersion(asha.storage, hex(8), hex(2), 8);
  await addDocument(asha.storage, hex(9), 'Kept');
  await go(asha);
  await deleteForever(asha.storage, hex(2));
  expect(await titles(asha.storage)).toEqual(['Kept']);

  expect((await go(asha)).erases).toBe(false);
  expect((await howMuchIsLeft(asha.storage)).toErase).toBe(1);
  expect((await leftOnServer(ashasWords, hex(2))).files).toHaveLength(1);
  // The other phone does not wait for that.
  await go(second);
  expect(await titles(second.storage)).toEqual(['Kept']);

  await server.runScript('3-delete.sql');
  expect(await go(asha)).toMatchObject({ erases: null, unreadable: 0 });
  expect((await howMuchIsLeft(asha.storage)).toErase).toBe(0);
  // Only the mark is left. Its number makes older apps wait for an update.
  expect(await leftOnServer(ashasWords, hex(2))).toEqual({
    entries: ['deleted 3'],
    files: [],
  });
  expect((await leftOnServer(ashasWords, hex(8))).files).toEqual([]);
  expect((await leftOnServer(ashasWords, hex(9))).files).toHaveLength(1);

  // The other phone finds the server clean, and a new one gets the rest.
  await go(second);
  expect((await howMuchIsLeft(second.storage)).toErase).toBe(0);
  const third = await newPhone(ashasWords);
  expect((await go(third)).unreadable).toBe(0);
  expect(await titles(third.storage)).toEqual(['Kept']);
  await addDocument(asha.storage, hex(7), 'After it');
  await go(asha);
  await go(second);
  expect(await titles(second.storage)).toEqual(['After it', 'Kept']);
});

test('a phone that had not heard of it cannot bring it back', async () => {
  const second = await newPhone(ashasWords);
  await go(second);
  await letIn(asha, ravi);
  await setNominee(asha.storage, ravi.account, true);
  await go(asha);
  await go(ravi);
  await go(second);
  const vault = await ravi.vaultOf(asha);
  await deleteForever(asha.storage, hex(2));
  await go(asha);
  // Both were away meanwhile, and changed the document and gave it a new file.
  for (const [storage, file] of [
    [second.storage, hex(5)],
    [vault, hex(6)],
  ] as const) {
    await addVersion(storage, file, hex(2), 9);
    await storage.execute(
      'UPDATE document SET title = ?, changed_at = ? WHERE id = ?',
      ['Changed', at(9), hex(2)],
    );
  }
  await go(ravi);
  await go(second);
  for (const phone of [asha, second, ravi, asha]) {
    expect((await go(phone)).unreadable).toBe(0);
  }
  for (const storage of [asha.storage, second.storage, vault]) {
    expect(await titles(storage)).toEqual([]);
    for (const table of ['file', 'waiting_file', 'outbox']) {
      const { rows } = await storage.execute(`SELECT * FROM ${table}`);
      expect(rows).toEqual([]);
    }
  }
  expect((await howMuchIsLeft(asha.storage)).toErase).toBe(0);
  for (const id of [hex(2), hex(5), hex(6)]) {
    expect((await leftOnServer(ashasWords, id)).files).toEqual([]);
  }
  // Said twice, as something about the document came after the first time.
  expect((await leftOnServer(ashasWords, hex(2))).entries).toEqual([
    'deleted 3',
    'deleted 3',
  ]);
});

test('a document deleted before it was sent never leaves the phone', async () => {
  await addDocument(asha.storage, hex(9), 'By mistake');
  await deleteForever(asha.storage, hex(9));
  await go(asha);
  expect(await leftOnServer(ashasWords, hex(9))).toEqual({
    entries: ['deleted 3'],
    files: [],
  });
});

test('a nominee cannot delete, whatever their phone sends', async () => {
  await letIn(asha, ravi);
  await setNominee(asha.storage, ravi.account, true);
  await go(asha);
  await go(ravi);
  await deleteForever(await ravi.vaultOf(asha), hex(2));
  await go(ravi);
  expect((await go(asha)).unreadable).toBe(1);
  expect(await titles(asha.storage)).toEqual(['Licence']);
  expect((await leftOnServer(ashasWords, hex(2))).files).toHaveLength(1);
});

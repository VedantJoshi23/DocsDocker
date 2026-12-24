/**
 * Runs in place of Vault, with made-up data. StorageCheck.kt starts it and
 * then looks through the files it leaves. See README.md.
 */
/* global crypto */
import 'react-native-get-random-values';
import { createElement } from 'react';
import { AppRegistry, Text } from 'react-native';
import { open } from '@op-engineering/op-sqlite';
import {
  openBackup,
  restoreInto,
  writeBackup,
  WrongWords,
} from '../src/storage/backup';
import { newWords } from '../src/storage/words';
import { AREA } from '../src/map/area';
import { nearest, nearestHospital, savedPlaces } from '../src/map/places';
import files from '../src/native/NativeVaultFiles';
import {
  addFetched,
  apply,
  nextToSend,
  startNoting,
  unwrap,
  waitingFiles,
  wrap,
} from '../src/sync/changes';
import { keyOfWords, lock, newKeys, unlock } from '../src/sync/lockbox';
import { madeAt, openStorage } from '../src/storage/storage';

// The check needs no screen. This is for somebody who opens it by mistake.
const Notice = () =>
  createElement(
    Text,
    { style: { padding: 48, fontSize: 20 } },
    'This is a test of Vault and removes itself. Please open Vault instead.',
  );
AppRegistry.registerComponent('VaultApp', () => Notice);

const hex = length =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), b =>
    b.toString(16).padStart(2, '0'),
  ).join('');

const FILE_BYTES = 10 * 1024 * 1024;

function expect(what, right) {
  if (!right) {
    throw new Error(what);
  }
}

async function check(marker, vault) {
  const file = new Uint8Array(FILE_BYTES);
  for (let i = 0; i < file.length; i++) {
    file[i] = marker.charCodeAt(i % marker.length);
  }

  let storage = await openStorage(vault);
  const made = (await madeAt(storage)).getTime();
  expect('the date is now', Math.abs(Date.now() - made) < 60_000);
  await storage.execute('CREATE TABLE sample (words TEXT, file BLOB)');
  const start = Date.now();
  await storage.execute('INSERT INTO sample VALUES (?, ?)', [marker, file]);
  const wrote = Date.now() - start;
  storage.close();

  const wrongKey = await openStorage({ ...vault, key: hex(32) }).then(
    () => 'opened',
    () => 'refused',
  );
  expect('a wrong key is refused', wrongKey === 'refused');

  storage = await openStorage(vault);
  const from = Date.now();
  const { rows } = await storage.execute('SELECT * FROM sample');
  const read = Date.now() - from;
  const back = new Uint8Array(rows[0].file);
  expect('the words come back', rows[0].words === marker);
  expect(
    'the file comes back',
    back.length === file.length && back.every((b, i) => b === file[i]),
  );
  expect('the date stays', (await madeAt(storage)).getTime() === made);
  const details = await checkDocument(storage);
  const places = checkPlaces();
  const sync = await checkSync();
  const backup = await checkBackup(storage);
  // Left open, so that any side files are looked through as well.
  return `ok: 10 MB written in ${wrote} ms, read in ${read} ms; ${details}; ${places}; ${sync}; ${backup}`;
}

/** A made-up licence, from Android into the database, out again and read. */
async function checkDocument(storage) {
  await files.fetch();
  const data = files.fetched();
  await storage.execute('INSERT INTO sample VALUES (?, ?)', ['licence', data]);
  const { rows } = await storage.execute(
    "SELECT file FROM sample WHERE words = 'licence'",
  );
  const back = rows[0].file;
  expect('it is an ArrayBuffer', back instanceof ArrayBuffer);
  const start = Date.now();
  const page = await files.page(back, '', 0, 1200);
  const drawn = Date.now();
  expect('it is drawn', page.type === 'picture' && page.uri.length > 10_000);
  const { kind, number, expiry } = await files.details(back, '');
  expect(
    `it is read: ${kind} ${number} ${expiry}`,
    kind === 'LICENCE' &&
      number === 'GJ01 20110000001' &&
      expiry === '2027-02-04',
  );
  return `picture drawn in ${drawn - start} ms, read in ${
    Date.now() - drawn
  } ms`;
}

/** The emergency and Nearby screens use these as soon as a position arrives. */
function checkPlaces() {
  const middle = {
    latitude: (AREA.north + AREA.south) / 2,
    longitude: (AREA.east + AREA.west) / 2,
  };
  const start = Date.now();
  const hospital = nearestHospital(middle);
  const found = Date.now();
  const byName = nearest(savedPlaces, null, null);
  const sorted = Date.now();
  expect('a hospital is near', hospital.away < 5000);
  expect('all places are listed', byName.length > 1000);
  return `hospital found in ${found - start} ms, places sorted by name in ${
    sorted - found
  } ms`;
}

/** Two vaults exchange what they have, as two phones would, but without a server. */
async function checkSync() {
  const account = '11111111-1111-4111-8111-111111111111';
  const keys = newKeys();
  const [one, two] = [
    await openStorage({ name: `vault-${hex(8)}`, key: hex(32) }),
    await openStorage({ name: `vault-${hex(8)}`, key: hex(32) }),
  ];
  const name = 'આશા पटेल 👪';
  const person = hex(16);
  const rows = 40;
  await one.execute(
    `INSERT INTO person (id, is_owner, name, abha, added_at, changed_at)
     VALUES (?, 1, ?, '12-3456', 'x', 'x')`,
    [person, name],
  );
  const id = hex(16);
  await one.execute(
    `INSERT INTO document (id, title, category, person_id, added_at, changed_at)
     VALUES (?, 'Licence', 'vehicle', ?, 'x', 'x')`,
    [id, person],
  );
  await one.execute(
    "INSERT INTO file VALUES (?, ?, 'x', NULL, NULL, 'pdf', '', 3, ?)",
    [id, id, new Uint8Array([1, 2, 3])],
  );
  await startNoting(one, account, keys);
  for (let i = 0; i < rows; i++) {
    await one.execute(
      `INSERT INTO note (id, person_id, section, label, value, added_at, changed_at)
       VALUES (?, ?, 'identity', 'PAN', ?, 'x', 'x')`,
      [hex(16), person, `number ${i}`],
    );
  }
  const waiting = await nextToSend(one, 100);
  expect('every change is noted', waiting.length === rows + 3);
  const start = Date.now();
  const sent = waiting.map(({ change }) => wrap(change, keys, account));
  const locked = Date.now();
  const changes = sent.map(change =>
    unwrap({ ...change, seq: 1 }, keys, account),
  );
  const opened = Date.now();
  await startNoting(two, account, keys);
  // The other way round for the notes would break their link to the person.
  for (const [i, change] of [...changes, ...changes].entries()) {
    await apply(two, change, i + 1, false);
  }
  expect('the file is waited for', (await waitingFiles(two))[0] === id);
  await addFetched(two, id, new Uint8Array([1, 2, 3]).buffer);
  for (const table of ['person', 'document', 'file', 'note']) {
    const [a, b] = await Promise.all(
      [one, two].map(async s =>
        JSON.stringify(
          (
            await s.execute(
              table === 'file'
                ? 'SELECT id, document_id, type, size, hex(data) AS data FROM file'
                : `SELECT * FROM ${table} ORDER BY id`,
            )
          ).rows,
        ),
      ),
    );
    expect(`${table} is the same in both`, a === b && a.length > 2);
  }
  expect('nothing is sent back', (await nextToSend(two, 1)).length === 0);
  await two.execute("UPDATE person SET name = 'Later', changed_at = 'a'");
  const [{ change }] = await nextToSend(two, 1);
  await apply(one, change, 1, false);
  const { rows: after } = await one.execute('SELECT name FROM person');
  expect('a later change wins', after[0].name === 'Later');
  const from = Date.now();
  const words = newWords();
  const box = lock(keys, keyOfWords(words, account), 'x');
  const same = unlock(box, keyOfWords(words, account), 'x');
  expect('the words open the account', same.own === keys.own);
  const took = Date.now() - from;
  one.close();
  two.close();
  return `${sent.length} changes locked in ${locked - start} ms, opened in ${
    opened - locked
  } ms, words in ${took} ms`;
}

/** Makes a backup, refuses wrong words, and restores into a second vault. */
async function checkBackup(storage) {
  await storage.execute(
    `INSERT INTO document (id, title, category, expiry, added_at, changed_at)
     VALUES ('d', 'Licence', 'vehicle', '2027-02-04', 'x', 'x')`,
  );
  await storage.execute(
    `INSERT INTO file SELECT 'f', 'd', 'x', NULL, NULL, 'picture', '',
       length(file), file FROM sample WHERE words = 'licence'`,
  );
  const words = newWords();
  const start = Date.now();
  await writeBackup(storage, words);
  const wrote = Date.now() - start;
  // In the app, Android copies the file out and in again under this name.
  await copyBackup(storage);
  const wrong = await openBackup(newWords()).then(
    () => 'opened',
    e => (e instanceof WrongWords ? 'refused' : e.message),
  );
  expect(`wrong words are refused: ${wrong}`, wrong === 'refused');
  const second = { name: `vault-${hex(8)}`, key: hex(32) };
  const from = Date.now();
  const backup = await openBackup(words);
  await restoreInto(backup, second);
  backup.close();
  const restored = await openStorage(second);
  const took = Date.now() - from;
  const same = 'SELECT hex(data) AS data, expiry FROM file, document';
  const [a, b] = await Promise.all(
    [storage, restored].map(async s => (await s.execute(same)).rows),
  );
  expect('one document is back', b.length === 1);
  expect('it is the same', JSON.stringify(a) === JSON.stringify(b));
  const deleted = await restored.execute('DELETE FROM file').then(
    () => true,
    () => false,
  );
  expect('the restored vault refuses to delete, too', !deleted);
  restored.close();
  return `backup written in ${wrote} ms, restored in ${took} ms`;
}

/** Kotlin renames backup.tmp when it sees this file, and then removes the file. */
async function copyBackup(storage) {
  const name = 'copy-please.db';
  const please = open({ name });
  please.executeSync('CREATE TABLE t (t)');
  please.close();
  for (;;) {
    // Not a timer: those stand still while no screen is open. This takes a moment.
    await storage.execute(
      `WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n LIMIT 100000)
       SELECT count(*) FROM n`,
    );
    try {
      open({ name, failOnCreate: true }).close();
    } catch {
      return;
    }
  }
}

async function run() {
  const marker = `marker-${hex(12)}`;
  const vault = { name: `vault-${hex(8)}`, key: hex(32) };
  const result = await check(marker, vault).catch(e => `failed: ${e.message}`);
  // Not encrypted on purpose: the search has to find the marker in here.
  const plain = open({ name: 'plain.db' });
  await plain.execute(
    'CREATE TABLE result (result TEXT, marker TEXT, name TEXT, secret TEXT)',
  );
  await plain.execute('INSERT INTO result VALUES (?, ?, ?, ?)', [
    result,
    marker,
    vault.name,
    vault.key,
  ]);
  plain.close();
}

run();

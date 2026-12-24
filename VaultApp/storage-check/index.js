/**
 * Runs in place of Vault, with made-up data. StorageCheck.kt starts it and
 * then looks through the files it leaves. See README.md.
 */
/* global crypto */
import 'react-native-get-random-values';
import { open } from '@op-engineering/op-sqlite';
import files from '../src/native/NativeVaultFiles';
import { madeAt, openStorage } from '../src/storage/storage';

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
  // Left open, so that any side files are looked through as well.
  return `ok: 10 MB written in ${wrote} ms, read in ${read} ms; ${details}`;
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

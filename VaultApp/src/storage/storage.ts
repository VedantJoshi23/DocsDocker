import { isSQLCipher, open, type DB } from '@op-engineering/op-sqlite';
import type { VaultKey } from '../lock/vaultKey';

/**
 * Everything Vault keeps, records and files alike, goes into this one database.
 * SQLCipher scrambles all of it with the key from the phone's secure storage.
 */
export type Storage = DB;

/**
 * Each entry takes the storage from one version to the next. Entries that have
 * been released are never changed: only add new ones.
 */
const versions: string[][] = [
  [
    `CREATE TABLE about (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       made_at TEXT NOT NULL
     ) STRICT`,
    "INSERT INTO about VALUES (1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
  ],
  [
    `CREATE TABLE document (
       id TEXT PRIMARY KEY,
       title TEXT NOT NULL,
       category TEXT NOT NULL,
       kind TEXT,
       number TEXT,
       expiry TEXT CHECK (expiry GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       archived_at TEXT
     ) STRICT`,
    // Replacing a document adds a file, so every earlier version stays.
    `CREATE TABLE file (
       id TEXT PRIMARY KEY,
       document_id TEXT NOT NULL REFERENCES document (id),
       added_at TEXT NOT NULL,
       came_from TEXT,
       name TEXT,
       type TEXT NOT NULL CHECK (type IN ('pdf', 'picture')),
       password TEXT NOT NULL,
       size INTEGER NOT NULL,
       data BLOB NOT NULL
     ) STRICT`,
    'CREATE INDEX file_by_document ON file (document_id, added_at)',
    'CREATE INDEX file_by_size ON file (size)',
    // The owner's rule: nothing is deleted. Not even by a mistake in the code.
    ...['document', 'file'].map(
      table => `CREATE TRIGGER ${table}_stays BEFORE DELETE ON ${table}
       BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
    ),
    `CREATE TRIGGER file_is_final BEFORE UPDATE ON file
     BEGIN SELECT RAISE(ABORT, 'A stored file is never changed'); END`,
  ],
  ['CREATE TABLE setting (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT'],
  [
    // The owner of the vault, and those in the family who have no phone.
    `CREATE TABLE person (
       id TEXT PRIMARY KEY,
       is_owner INTEGER NOT NULL CHECK (is_owner IN (0, 1)),
       name TEXT NOT NULL,
       born TEXT CHECK (born GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
       blood TEXT,
       allergies TEXT,
       illnesses TEXT,
       medicines TEXT,
       abha TEXT,
       home TEXT,
       way_there TEXT,
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       archived_at TEXT
     ) STRICT`,
    'CREATE UNIQUE INDEX one_owner ON person (is_owner) WHERE is_owner = 1',
    // Taking out a contact or a note empties the row, but the row itself stays,
    // so that other phones can learn of it.
    `CREATE TABLE contact (
       id TEXT PRIMARY KEY,
       person_id TEXT NOT NULL REFERENCES person (id),
       name TEXT NOT NULL,
       relation TEXT,
       phone TEXT NOT NULL,
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       removed_at TEXT
     ) STRICT`,
    `CREATE TABLE note (
       id TEXT PRIMARY KEY,
       person_id TEXT NOT NULL REFERENCES person (id),
       section TEXT NOT NULL,
       label TEXT NOT NULL,
       value TEXT NOT NULL,
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       removed_at TEXT
     ) STRICT`,
    ...['person', 'contact', 'note'].map(
      table => `CREATE TRIGGER ${table}_stays BEFORE DELETE ON ${table}
       BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
    ),
    // Whose document it is. Empty means the owner's.
    'ALTER TABLE document ADD COLUMN person_id TEXT REFERENCES person (id)',
  ],
  [
    // Places the family adds to the map.
    `CREATE TABLE place (
       id TEXT PRIMARY KEY,
       name TEXT NOT NULL,
       kind TEXT NOT NULL,
       phone TEXT,
       latitude REAL NOT NULL,
       longitude REAL NOT NULL,
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       removed_at TEXT
     ) STRICT`,
    `CREATE TRIGGER place_stays BEFORE DELETE ON place
     BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
  ],
];

export async function bringUpToDate(storage: Storage) {
  const { rows } = await storage.execute('PRAGMA user_version');
  const version = Number(rows[0].user_version);
  if (version > versions.length) {
    throw new Error('This vault was made by a newer version of the app');
  }
  if (version < versions.length) {
    await storage.transaction(async tx => {
      for (const statement of versions.slice(version).flat()) {
        await tx.execute(statement);
      }
      await tx.execute(`PRAGMA user_version = ${versions.length}`);
    });
  }
}

/** Written as x'..', SQLCipher takes the 32 bytes as they are. */
export function rawKey(key: string): string {
  if (!/^[0-9a-f]{64}$/.test(key)) {
    throw new Error('Not a key');
  }
  return `x'${key}'`;
}

/** Fails with a wrong key or a damaged file, and then changes nothing. */
export async function openStorage({ name, key }: VaultKey): Promise<Storage> {
  // Without SQLCipher the library ignores the key and writes readable files.
  if (!isSQLCipher()) {
    throw new Error('This build cannot encrypt');
  }
  const storage = open({ name: `${name}.db`, encryptionKey: rawKey(key) });
  try {
    await storage.execute('PRAGMA foreign_keys = ON');
    await bringUpToDate(storage);
    return storage;
  } catch (error) {
    storage.close();
    throw error;
  }
}

export async function madeAt(storage: Storage): Promise<Date> {
  const { rows } = await storage.execute('SELECT made_at FROM about');
  return new Date(String(rows[0].made_at));
}

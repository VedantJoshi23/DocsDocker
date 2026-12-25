import { isSQLCipher, open, type DB } from '@op-engineering/op-sqlite';
import type { VaultKey } from '../lock/vaultKey';

/**
 * Everything Oritra keeps, records and files alike, goes into this one database.
 * SQLCipher scrambles all of it with the key from the phone's secure storage.
 */
export type Storage = DB;

/** Released entries use this, so what it makes must not change. */
const noted = (table: string, columns: string) =>
  ['INSERT', 'UPDATE'].map(
    event => `CREATE TRIGGER ${table}_${event.toLowerCase()}_is_noted
         AFTER ${event} ON ${table}
         WHEN (SELECT watching = 1 AND applying = 0 FROM sync)
         BEGIN
           INSERT INTO sync_row VALUES ('${table}', NEW.id, 1, NEW.changed_at,
               lower(hex(randomblob(16))))
             ON CONFLICT (tbl, id) DO UPDATE
             SET rev = rev + 1, at = excluded.at, change = excluded.change;
           ${
             // What was taken out must not leave the phone any more.
             columns.includes('removed_at')
               ? `DELETE FROM outbox WHERE NEW.removed_at IS NOT NULL
                    AND tbl = '${table}' AND id = NEW.id;`
               : ''
           }
           INSERT INTO outbox (change, tbl, id, rev, at, data)
             SELECT change, tbl, id, rev, at, json_object(${columns
               .split(' ')
               .map(column => `'${column}', NEW.${column}`)
               .join(', ')})
             FROM sync_row WHERE tbl = '${table}' AND id = NEW.id;
         END`,
  );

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
  // Sync with the person's other phones. See src/sync.
  [
    `CREATE TABLE sync (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       account TEXT,
       email TEXT,
       session TEXT,
       keys TEXT,
       watching INTEGER NOT NULL DEFAULT 0,
       applying INTEGER NOT NULL DEFAULT 0,
       seen INTEGER NOT NULL DEFAULT 0,
       synced_at TEXT
     ) STRICT`,
    'INSERT INTO sync (id) VALUES (1)',
    // Which change each row shows now. The highest rev wins on every phone.
    `CREATE TABLE sync_row (
       tbl TEXT NOT NULL,
       id TEXT NOT NULL,
       rev INTEGER NOT NULL,
       at TEXT NOT NULL,
       change TEXT NOT NULL,
       PRIMARY KEY (tbl, id)
     ) STRICT`,
    // What still has to be sent.
    `CREATE TABLE outbox (
       n INTEGER PRIMARY KEY AUTOINCREMENT,
       change TEXT NOT NULL UNIQUE,
       tbl TEXT NOT NULL,
       id TEXT NOT NULL,
       rev INTEGER NOT NULL,
       at TEXT NOT NULL,
       data TEXT NOT NULL
     ) STRICT`,
    // Files that are known of, but not here yet.
    `CREATE TABLE waiting_file (
       id TEXT PRIMARY KEY,
       document_id TEXT NOT NULL,
       data TEXT NOT NULL
     ) STRICT`,
    // The database itself notes every change, so that no screen can forget to.
    ...Object.entries({
      person:
        'is_owner name born blood allergies illnesses medicines abha home way_there added_at changed_at archived_at',
      place:
        'name kind phone latitude longitude added_at changed_at removed_at',
      document:
        'title category kind number expiry added_at changed_at archived_at person_id',
      contact: 'person_id name relation phone added_at changed_at removed_at',
      note: 'person_id section label value added_at changed_at removed_at',
    }).flatMap(([table, columns]) => noted(table, columns)),
    `CREATE TRIGGER file_insert_is_noted AFTER INSERT ON file
     WHEN (SELECT watching = 1 AND applying = 0 FROM sync)
     BEGIN
       INSERT INTO sync_row
         VALUES ('file', NEW.id, 1, NEW.added_at, lower(hex(randomblob(16))));
       INSERT INTO outbox (change, tbl, id, rev, at, data)
         SELECT change, tbl, id, rev, at, json_object(
           'document_id', NEW.document_id, 'added_at', NEW.added_at,
           'came_from', NEW.came_from, 'name', NEW.name, 'type', NEW.type,
           'password', NEW.password, 'size', NEW.size)
         FROM sync_row WHERE tbl = 'file' AND id = NEW.id;
     END`,
  ],
  // Family sharing. See src/family.
  [
    // Who may see this vault. Every permission has a row of its own, and `id` is
    // also its name on the server, so that an ended one can never come back.
    `CREATE TABLE relative (
       id TEXT PRIMARY KEY,
       account TEXT NOT NULL,
       name TEXT,
       sign_key TEXT NOT NULL,
       box_key TEXT,
       invite TEXT,
       nominee INTEGER NOT NULL CHECK (nominee IN (0, 1)),
       added_at TEXT NOT NULL,
       changed_at TEXT NOT NULL,
       ended_at TEXT,
       -- Its end has come by in the list of changes. Later ones do not count.
       ended_there INTEGER NOT NULL DEFAULT 0
     ) STRICT`,
    `CREATE TRIGGER relative_stays BEFORE DELETE ON relative
     BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
    ...noted(
      'relative',
      'account name sign_key box_key invite nominee added_at changed_at ended_at',
    ),
    // What the nominee did, for the person to look through.
    `CREATE TABLE helped (
       change TEXT PRIMARY KEY,
       tbl TEXT NOT NULL,
       id TEXT NOT NULL,
       at TEXT NOT NULL,
       account TEXT NOT NULL
     ) STRICT`,
    'CREATE INDEX helped_with ON helped (tbl, id)',
    // Vaults of relatives on this phone. Each is a database of its own.
    `CREATE TABLE family_vault (
       account TEXT PRIMARY KEY,
       share TEXT NOT NULL,
       name TEXT NOT NULL,
       nominee INTEGER NOT NULL,
       file TEXT NOT NULL,
       key TEXT NOT NULL
     ) STRICT`,
    // Changes are signed from here on, and a signed one has come by in the list.
    'ALTER TABLE sync ADD COLUMN signing INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE sync ADD COLUMN signed_seen INTEGER NOT NULL DEFAULT 0',
    // In the vault of a relative: the key that their signatures fit.
    'ALTER TABLE sync ADD COLUMN owner_key TEXT',
  ],
  // Deleting a document for ever. Only the owner of the vault can.
  [
    // All that is left of one, so that every phone hears of it and none brings it
    // back. Nothing else can be deleted: the triggers below look here.
    `CREATE TABLE deleted (
       id TEXT PRIMARY KEY,
       changed_at TEXT NOT NULL
     ) STRICT`,
    `CREATE TRIGGER deleted_stays BEFORE DELETE ON deleted
     BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
    ...noted('deleted', 'changed_at'),
    // What the server may still have of them: the document, and its files.
    `CREATE TABLE to_erase (
       id TEXT PRIMARY KEY,
       document_id TEXT NOT NULL
     ) STRICT`,
    ...Object.entries({ document: 'id', file: 'document_id' }).flatMap(
      ([table, column]) => [
        `DROP TRIGGER ${table}_stays`,
        `CREATE TRIGGER ${table}_stays BEFORE DELETE ON ${table}
         WHEN NOT EXISTS (SELECT 1 FROM deleted WHERE id = OLD.${column})
         BEGIN SELECT RAISE(ABORT, 'Nothing in the vault is deleted'); END`,
      ],
    ),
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

/**
 * Fails with a wrong key or a damaged file, and then changes nothing. `loose` is
 * for the vaults of relatives, where a row may come before the one it belongs to.
 */
export async function openStorage(
  { name, key }: VaultKey,
  loose = false,
): Promise<Storage> {
  // Without SQLCipher the library ignores the key and writes readable files.
  if (!isSQLCipher()) {
    throw new Error('This build cannot encrypt');
  }
  const storage = open({ name: `${name}.db`, encryptionKey: rawKey(key) });
  try {
    await storage.execute(`PRAGMA foreign_keys = ${loose ? 'OFF' : 'ON'}`);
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

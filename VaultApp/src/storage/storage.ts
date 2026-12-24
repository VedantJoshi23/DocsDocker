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
];

async function bringUpToDate(storage: Storage) {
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

/** Fails with a wrong key or a damaged file, and then changes nothing. */
export async function openStorage({ name, key }: VaultKey): Promise<Storage> {
  // Without SQLCipher the library ignores the key and writes readable files.
  if (!isSQLCipher()) {
    throw new Error('This build cannot encrypt');
  }
  if (!/^[0-9a-f]{64}$/.test(key)) {
    throw new Error('Not a key');
  }
  // Written as x'..', SQLCipher takes the 32 bytes as they are.
  const storage = open({ name: `${name}.db`, encryptionKey: `x'${key}'` });
  try {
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

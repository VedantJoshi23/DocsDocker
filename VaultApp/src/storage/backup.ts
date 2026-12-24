import { open } from '@op-engineering/op-sqlite';
import type { VaultKey } from '../lock/vaultKey';
import { bringUpToDate, rawKey, type Storage } from './storage';

/**
 * A backup is a second database, written by SQLCipher itself and encrypted with
 * the recovery words instead of this phone's key. Android then copies it to the
 * place the person chooses. See VaultFilesModule.kt for the two file names.
 */
export const BACKUP_FILE = 'backup.tmp';
export const RESTORE_FILE = 'restore.tmp';

/** The words do not open the file, or it is not a backup. */
export class WrongWords extends Error {}

const beside = (storage: Storage, name: string) =>
  storage.getDbPath().replace(/[^/]*$/, name);

async function version(storage: Storage): Promise<number> {
  const { rows } = await storage.execute('PRAGMA user_version');
  return Number(rows[0].user_version);
}

/** Copies everything from one open database into a new one with its own key. */
async function copyInto(
  storage: Storage,
  path: string,
  key: string,
  ...afterwards: string[]
) {
  const from = await version(storage);
  await storage.execute('ATTACH DATABASE ? AS copy KEY ?', [path, key]);
  try {
    await storage.transaction(async tx => {
      await tx.execute("SELECT sqlcipher_export('copy')");
      await tx.execute(`PRAGMA copy.user_version = ${from}`);
      for (const statement of afterwards) {
        await tx.execute(statement);
      }
    });
  } finally {
    await storage.execute('DETACH DATABASE copy');
  }
}

async function contents(storage: Storage) {
  const { rows } = await storage.execute(
    `SELECT (SELECT count(*) FROM document) AS documents,
       (SELECT count(*) FROM file) AS files,
       (SELECT count(*) FROM person) AS people,
       (SELECT count(*) FROM contact) AS contacts,
       (SELECT count(*) FROM note) AS notes,
       (SELECT count(*) FROM place) AS places,
       (SELECT count(*) FROM relative) AS relatives,
       (SELECT count(*) FROM deleted) AS deleted,
       (SELECT total(size) FROM file) AS bytes,
       (SELECT total(length(data)) FROM file) AS stored`,
  );
  return JSON.stringify(rows[0]);
}

/** Every page of the file carries a seal, which this looks at. */
async function isWhole(storage: Storage) {
  const { rows } = await storage.execute('PRAGMA cipher_integrity_check');
  return rows.length === 0;
}

/** Writes the backup next to the vault, then opens it with the words to check it. */
export async function writeBackup(storage: Storage, words: string) {
  await copyInto(storage, beside(storage, BACKUP_FILE), words);
  const copy = open({ name: BACKUP_FILE, encryptionKey: words });
  try {
    if (
      !(await isWhole(copy)) ||
      (await contents(copy)) !== (await contents(storage))
    ) {
      throw new Error('The backup is not complete');
    }
  } finally {
    copy.close();
  }
}

/** Opens the chosen backup with the words, before anything is changed. */
export async function openBackup(words: string): Promise<Storage> {
  const backup = open({
    name: RESTORE_FILE,
    encryptionKey: words,
    failOnCreate: true,
  });
  try {
    await backup.execute('SELECT made_at FROM about');
  } catch {
    backup.close();
    throw new WrongWords();
  }
  try {
    if (!(await isWhole(backup))) {
      throw new Error('The backup is damaged');
    }
    // Refuses a backup made by a newer app.
    await bringUpToDate(backup);
    return backup;
  } catch (error) {
    backup.close();
    throw error;
  }
}

/** Fills the file of a new vault from an open backup. */
export async function restoreInto(backup: Storage, { name, key }: VaultKey) {
  // The backup was opened so that it creates no files, which also holds for a
  // file attached to it. So the empty vault has to be there first.
  const file = `${name}.db`;
  open({ name: file, encryptionKey: rawKey(key) }).close();
  await copyInto(
    backup,
    beside(backup, file),
    rawKey(key),
    // Two phones with one sign-in would throw each other out.
    'UPDATE copy.sync SET session = NULL',
    // The vaults of relatives are not in the backup, and are fetched again.
    'DELETE FROM copy.family_vault',
  );
}

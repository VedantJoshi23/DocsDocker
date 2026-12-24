import type { Scalar } from '@op-engineering/op-sqlite';
import { randomHex } from '../lock/random';
import type { Storage } from '../storage/storage';
import { signEverything } from '../sync/changes';
import type { Code } from './code';

/** Somebody who may see this vault. */
export interface Relative {
  account: string;
  name: string;
  /** May also add and change things, and see ID and bank details. */
  nominee: boolean;
  since: string;
}

export async function readRelatives(storage: Storage): Promise<Relative[]> {
  const { rows } = await storage.execute(
    `SELECT account, name, nominee, added_at FROM relative
     WHERE ended_at IS NULL ORDER BY added_at`,
  );
  // Two phones may have added the same person at the same time.
  const all = new Map<string, Relative>();
  for (const row of rows) {
    all.set(String(row.account), {
      account: String(row.account),
      name: String(row.name),
      nominee: row.nominee === 1,
      since: String(row.added_at),
    });
  }
  return [...all.values()];
}

type Command = [string, Scalar[]];

const now = () => new Date().toISOString();

const end = (account: string, at: string): Command => [
  `UPDATE relative SET ended_at = ?, changed_at = ?
   WHERE account = ? AND ended_at IS NULL`,
  [at, at, account],
];

const add = (code: Code, nominee: boolean, at: string): Command => [
  `INSERT INTO relative (id, account, name, sign_key, box_key, invite, nominee,
     added_at, changed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    randomHex(16),
    code.account,
    code.name,
    code.sign,
    code.box,
    code.invite,
    nominee ? 1 : 0,
    at,
    at,
  ],
];

/** Takes effect with the next exchange. Scanning the same person again is fine. */
export async function addRelative(storage: Storage, code: Code) {
  const { rows } = await storage.execute('SELECT signing FROM sync');
  if (rows[0].signing !== 1) {
    await signEverything(storage);
  }
  const at = now();
  await storage.executeBatch([end(code.account, at), add(code, false, at)]);
}

/** Other rights mean a new permission, with other keys in its letter. */
export async function setNominee(
  storage: Storage,
  account: string,
  nominee: boolean,
) {
  const { rows } = await storage.execute(
    `SELECT * FROM relative WHERE account = ? AND ended_at IS NULL
     ORDER BY added_at DESC LIMIT 1`,
    [account],
  );
  const code: Code = {
    account,
    name: String(rows[0].name),
    sign: String(rows[0].sign_key),
    box: String(rows[0].box_key),
    invite: String(rows[0].invite),
  };
  const at = now();
  await storage.executeBatch([end(account, at), add(code, nominee, at)]);
}

export const endRelative = (storage: Storage, account: string) =>
  storage.executeBatch([end(account, now())]);

export interface Help {
  id: string;
  what: string;
  at: string;
}

const words: Record<string, string> = {
  document: 'details',
  file: 'the document itself',
  person: 'emergency details',
  contact: 'trusted contact',
  note: 'line in My information',
};

/** What the nominee did, the newest first. */
export async function readHelp(
  storage: Storage,
  account: string,
  limit = 50,
): Promise<Help[]> {
  const { rows } = await storage.execute(
    `SELECT h.change, h.tbl, h.at, coalesce(d.title, p.name, c.name, n.label) AS name
     FROM helped h
     LEFT JOIN file f ON h.tbl = 'file' AND f.id = h.id
     LEFT JOIN document d ON d.id = coalesce(f.document_id,
       CASE h.tbl WHEN 'document' THEN h.id END)
     LEFT JOIN person p ON h.tbl = 'person' AND p.id = h.id
     LEFT JOIN contact c ON h.tbl = 'contact' AND c.id = h.id
     LEFT JOIN note n ON h.tbl = 'note' AND n.id = h.id
     WHERE h.account = ? ORDER BY h.at DESC, h.rowid DESC LIMIT ?`,
    [account, limit],
  );
  return rows.map(row => ({
    id: String(row.change),
    // The name is empty once something was taken out.
    what: `${row.name || 'Taken out'}: ${words[String(row.tbl)]}`,
    at: String(row.at),
  }));
}

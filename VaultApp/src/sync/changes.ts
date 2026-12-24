import type { Scalar } from '@op-engineering/op-sqlite';
import native from '../native/NativeVaultSync';
import type { Storage } from '../storage/storage';
import { digest, keyOfFile, lock, unlock, type Keys } from './lockbox';
import type { SentChange, StoredChange } from './server';

/** Raised when what is sent changes so much that older apps cannot read it. */
const FORMAT = 3;
/**
 * Only for what older apps would leave out for good, which is that a document
 * was deleted. They wait until they are updated.
 */
const DELETED = 3;
const SIGNED = 2;
/** From before family sharing, and still written until the person shares. */
const UNSIGNED = 1;

type Row = Record<string, string | number | null>;

/** One new state of one row. `id` belongs to the change, `row` to the row. */
export interface Change {
  id: string;
  tbl: string;
  row: string;
  rev: number;
  at: string;
  data: Row;
}

/**
 * All columns but `id`, those that relatives must never see, and whether a
 * nominee may change it.
 */
const tables: Record<
  string,
  { columns: string[]; own: string[]; helper?: boolean }
> = {
  person: {
    columns:
      'is_owner name born blood allergies illnesses medicines abha home way_there added_at changed_at archived_at'.split(
        ' ',
      ),
    own: ['abha'],
    helper: true,
  },
  place: {
    columns:
      'name kind phone latitude longitude added_at changed_at removed_at'.split(
        ' ',
      ),
    own: [],
  },
  document: {
    columns:
      'title category kind number expiry added_at changed_at archived_at person_id'.split(
        ' ',
      ),
    own: [],
    helper: true,
  },
  contact: {
    columns:
      'person_id name relation phone added_at changed_at removed_at'.split(' '),
    own: [],
    helper: true,
  },
  note: {
    columns:
      'person_id section label value added_at changed_at removed_at'.split(' '),
    own: ['section', 'label', 'value'],
    helper: true,
  },
  file: {
    columns: 'document_id added_at came_from name type password size'.split(
      ' ',
    ),
    own: [],
    helper: true,
  },
  // Relatives learn from it whose signature counts, but not who else is there.
  relative: {
    columns:
      'account name sign_key box_key invite nominee added_at changed_at ended_at'.split(
        ' ',
      ),
    own: ['name', 'box_key', 'invite'],
  },
  // The row has the id of the document. Not for a nominee.
  deleted: { columns: ['changed_at'], own: [] },
};

/** Made by a newer version of the app: this one must wait, not guess. */
export class NewerApp extends Error {}

const label = (account: string, id: string, part: 'body' | 'own') =>
  `${account} ${id} ${part}`;

/** The second part is in it by way of its digest, which is in the first part. */
const signedText = (account: string, id: string, body: string) =>
  `vault change 1 ${account} ${id} ${body}`;

/** `signer` is null as long as the person shares with nobody. */
export function wrap(
  { id, tbl, row, rev, at, data }: Change,
  keys: Keys,
  account: string,
  signer: string | null = null,
): SentChange {
  const { own } = tables[tbl];
  const open = Object.entries(data).filter(([name]) => !own.includes(name));
  const hidden = Object.entries(data).filter(([name]) => own.includes(name));
  const secret =
    hidden.length > 0
      ? lock(Object.fromEntries(hidden), keys.own, label(account, id, 'own'))
      : null;
  const body = lock(
    {
      v: tbl === 'deleted' ? DELETED : signer ? SIGNED : UNSIGNED,
      tbl,
      row,
      rev,
      at,
      data: Object.fromEntries(open),
      ...(tbl === 'file' ? { key: keyOfFile(keys, row) } : {}),
      ...(signer && secret ? { own: digest(secret) } : {}),
      // All that relatives see of it.
      ...(signer && data.abha ? { abha: String(data.abha).slice(-4) } : {}),
    },
    keys.shared,
    label(account, id, 'body'),
  );
  return {
    id,
    body,
    secret,
    ...(signer
      ? { sig: native!.sign(signer, signedText(account, id, body)) }
      : {}),
  };
}

export const isSignedBy = (
  key: string,
  { id, body, sig }: StoredChange,
  account: string,
) => !!sig && native!.isSigned(key, signedText(account, id, body), sig);

const ID = /^[0-9a-f]{32}$/;

/** Without the second key, what only the person may see is simply missing. */
export function unwrap(
  { id, body, secret, sig }: StoredChange,
  keys: Keys,
  account: string,
): Change {
  const found = unlock<
    Omit<Change, 'id'> & { v: number; own?: string; abha?: string }
  >(body, keys.shared, label(account, id, 'body'));
  if (found.v > FORMAT) {
    throw new NewerApp();
  }
  const { tbl, row, rev, at } = found;
  if (!(tbl in tables) || !ID.test(row) || !Number.isInteger(rev)) {
    throw new Error('Not a change');
  }
  if (keys.own === '') {
    const abha = found.abha ?? null;
    return { id, tbl, row, rev, at, data: { ...found.data, abha } };
  }
  if (sig && found.own !== (secret ? digest(secret) : undefined)) {
    throw new Error('Another second part');
  }
  const hidden = secret
    ? unlock<Row>(secret, keys.own, label(account, id, 'own'))
    : {};
  return { id, tbl, row, rev, at, data: { ...found.data, ...hidden } };
}

type Command = [string, Scalar[]];

/** So that what comes from the server is not sent back to it. */
const quietly = (commands: Command[]): Command[] => [
  ['UPDATE sync SET applying = 1', []],
  ...commands,
  ['UPDATE sync SET applying = 0', []],
];

/** The change shown now is older. The same on every phone, whoever is first. */
const isNewer = `(NOT EXISTS (SELECT 1 FROM sync_row WHERE tbl = ? AND id = ?)
  OR (SELECT (?, ?, ?) > (rev, at, change) FROM sync_row WHERE tbl = ? AND id = ?))`;

/** Takes a document and all its files off this phone, once `deleted` has it. */
const wipe = (id: string): Command[] => {
  const files = `SELECT id FROM file WHERE document_id = ?1
    UNION SELECT id FROM waiting_file WHERE document_id = ?1`;
  return [
    [
      `INSERT OR IGNORE INTO to_erase
       SELECT id, ?1 FROM (SELECT ?1 AS id UNION ${files})`,
      [id],
    ],
    [
      `DELETE FROM outbox WHERE (tbl = 'document' AND id = ?1)
         OR (tbl = 'file' AND id IN (${files}))`,
      [id],
    ],
    ['DELETE FROM waiting_file WHERE document_id = ?', [id]],
    ['DELETE FROM file WHERE document_id = ?', [id]],
    ['DELETE FROM document WHERE id = ?', [id]],
  ];
};

/** For ever, and with every version. The other phones hear of it. */
export const deleteForever = (storage: Storage, id: string) =>
  storage.executeBatch([
    [
      'INSERT OR IGNORE INTO deleted VALUES (?, ?)',
      [id, new Date().toISOString()],
    ],
    ...wipe(id),
  ]);

export const sayDeletedAgain = (storage: Storage, id: string) =>
  storage.execute('UPDATE deleted SET id = id WHERE id = ?', [id]);

/** A phone that had not heard of it yet may send something for it. */
const eraseLater = (id: string, document: Scalar): Command => [
  `INSERT OR IGNORE INTO to_erase
   SELECT ?, id FROM deleted WHERE id = ?`,
  [id, document],
];

function put({ id, tbl, row, rev, at, data }: Change): Command[] {
  const mark: Command = [
    `INSERT INTO sync_row VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (tbl, id) DO UPDATE
     SET rev = excluded.rev, at = excluded.at, change = excluded.change
     WHERE (excluded.rev, excluded.at, excluded.change) > (rev, at, change)`,
    [tbl, row, rev, at, id],
  ];
  if (tbl === 'deleted') {
    return [
      ['INSERT OR IGNORE INTO deleted VALUES (?, ?)', [row, data.changed_at]],
      ...wipe(row),
      mark,
    ];
  }
  if (tbl === 'file') {
    // The file itself is fetched later: see addFetched.
    return [
      [
        `INSERT OR IGNORE INTO waiting_file
         SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM file WHERE id = ?)
           AND NOT EXISTS (SELECT 1 FROM deleted WHERE id = ?)`,
        [row, data.document_id, JSON.stringify(data), row, data.document_id],
      ],
      eraseLater(row, data.document_id),
      mark,
    ];
  }
  if (tbl === 'note' && data.section == null) {
    return [mark]; // Not for relatives. See unwrap.
  }
  const { columns } = tables[tbl];
  return [
    [
      `INSERT INTO ${tbl} (id, ${columns.join(', ')})
       SELECT ${['id', ...columns].map(() => '?').join(', ')}
       WHERE NOT EXISTS (SELECT 1 FROM deleted WHERE id = ?)
       ON CONFLICT (id) DO UPDATE
       SET ${columns.map(c => `${c} = excluded.${c}`).join(', ')}
       WHERE ${isNewer}`,
      [
        row,
        ...columns.map(c => data[c] ?? null),
        row,
        ...[tbl, row, rev, at, id, tbl, row],
      ],
    ],
    ...(tbl === 'document' ? [eraseLater(row, row)] : []),
    ...(tbl === 'relative' && data.ended_at != null
      ? [['UPDATE relative SET ended_there = 1 WHERE id = ?', [row]] as Command]
      : []),
    mark,
  ];
}

/** Everything that hangs on one person goes to another, and other phones hear of it. */
function handOver(from: string, to: string, at: string): Command[] {
  return ['document', 'contact', 'note'].map(
    (tbl): Command => [
      `UPDATE ${tbl} SET person_id = ?, changed_at = ? WHERE person_id = ?`,
      [to, at, from],
    ],
  );
}

/**
 * Two phones may each have noted down their owner before they knew of each
 * other. Only one can stay. While joining it is the one from the account, and
 * after that the lower id, so that every phone chooses the same.
 */
async function putOwner(
  storage: Storage,
  change: Change,
  joining: boolean,
): Promise<Command[]> {
  const { rows } = await storage.execute(
    'SELECT id FROM person WHERE is_owner = 1',
  );
  const here = rows.length > 0 ? String(rows[0].id) : null;
  if (here === null || here === change.row) {
    return quietly(put(change));
  }
  const now = new Date().toISOString();
  if (joining || change.row < here) {
    return [
      ...quietly([
        [
          `UPDATE person SET is_owner = 0, archived_at = ? WHERE id = ?`,
          [now, here],
        ],
        ...put(change),
      ]),
      ...handOver(here, change.row, now),
    ];
  }
  const data = { ...change.data, is_owner: 0, archived_at: now };
  return [
    ...quietly(put({ ...change, data })),
    ...handOver(change.row, here, now),
  ];
}

/** What a nominee may do. Null if this goes further than that. */
export async function asHelper(
  storage: Storage,
  change: Change,
): Promise<Change | null> {
  if (!tables[change.tbl].helper) {
    return null;
  }
  if (change.tbl !== 'person') {
    return change;
  }
  // Their details, but not who is there and whose vault it is.
  const { rows } = await storage.execute(
    'SELECT is_owner, archived_at FROM person WHERE id = ?',
    [change.row],
  );
  return rows.length === 0
    ? null
    : { ...change, data: { ...change.data, ...(rows[0] as Row) } };
}

interface Arrived {
  seq: number;
  signed?: boolean;
  /** The nominee who made it, if it was not the person. */
  helper?: string | null;
}

/** Takes in one change, together with how far the server has been read. */
export async function apply(
  storage: Storage,
  change: Change | null,
  { seq, signed = false, helper = null }: Arrived,
  joining: boolean,
) {
  const commands =
    change === null
      ? []
      : change.tbl === 'person' && change.data.is_owner === 1
      ? await putOwner(storage, change, joining)
      : quietly(put(change));
  await storage.executeBatch([
    ...commands,
    ...(change && helper
      ? [
          [
            'INSERT OR IGNORE INTO helped VALUES (?, ?, ?, ?, ?)',
            [change.id, change.tbl, change.row, change.at, helper],
          ] as Command,
        ]
      : []),
    ['UPDATE sync SET seen = ? WHERE seen < ?', [seq, seq]],
    ...(signed
      ? [['UPDATE sync SET signing = 1, signed_seen = 1', []] as Command]
      : []),
  ]);
}

/** Files that are not here yet, the newest documents first. */
export async function waitingFiles(storage: Storage): Promise<string[]> {
  const { rows } = await storage.execute(
    `SELECT id FROM waiting_file
     ORDER BY json_extract(data, '$.added_at') DESC`,
  );
  return rows.map(row => String(row.id));
}

export async function addFetched(
  storage: Storage,
  id: string,
  file: ArrayBuffer,
) {
  const names = tables.file.columns;
  await storage.executeBatch(
    quietly([
      [
        `INSERT OR IGNORE INTO file (id, ${names.join(', ')}, data)
         SELECT id, ${names
           .map(name => `json_extract(data, '$.${name}')`)
           .join(', ')}, ?2 FROM waiting_file WHERE id = ?1`,
        // The file must not come first: the library would take it for a list.
        [id, file],
      ],
      ['DELETE FROM waiting_file WHERE id = ?', [id]],
    ]),
  );
}

/**
 * Starts noting changes, and lines up everything that is already here but not
 * on the server. Rows come before those that refer to them.
 */
export async function startNoting(
  storage: Storage,
  account: string,
  keys: Keys,
) {
  const unsent = (tbl: string) =>
    `id NOT IN (SELECT id FROM sync_row WHERE tbl = '${tbl}')`;
  const touch = (tbl: string): Command => [
    `UPDATE ${tbl} SET id = id WHERE ${unsent(tbl)}`,
    [],
  ];
  await storage.executeBatch([
    [
      'UPDATE sync SET watching = 1, account = ?, keys = ?',
      [account, JSON.stringify(keys)],
    ],
    ...['person', 'place', 'document'].map(touch),
    // A stored file cannot be touched, so it is lined up by hand.
    [
      `INSERT INTO outbox (change, tbl, id, rev, at, data)
       SELECT lower(hex(randomblob(16))), 'file', id, 1, added_at, json_object(
         ${tables.file.columns.map(c => `'${c}', ${c}`).join(', ')})
       FROM file WHERE ${unsent('file')}`,
      [],
    ],
    [
      `INSERT INTO sync_row SELECT tbl, id, rev, at, change FROM outbox
       WHERE tbl = 'file' AND ${unsent('file')}`,
      [],
    ],
    ...['contact', 'note', 'deleted'].map(touch),
  ]);
}

const fileData = `json_object(${tables.file.columns
  .map(c => `'${c}', ${c}`)
  .join(', ')})`;

/** Lines up rows again that the server has already, to have them signed. */
function again(where: string, values: Scalar[] = []): Command[] {
  const touch = (tbl: string): Command => [
    `UPDATE ${tbl} SET id = id WHERE ${where}`,
    values,
  ];
  // A stored file cannot be touched, and one may still be on its way here.
  const here = `(SELECT id, added_at, ${fileData} AS data FROM file
     UNION ALL SELECT id, json_extract(data, '$.added_at'), data
     FROM waiting_file)`;
  return [
    ...['person', 'place', 'document'].map(touch),
    [
      `INSERT INTO sync_row
       SELECT 'file', id, 1, added_at, lower(hex(randomblob(16)))
       FROM ${here} WHERE ${where}
       ON CONFLICT (tbl, id) DO UPDATE
       SET rev = rev + 1, change = excluded.change`,
      values,
    ],
    [
      `INSERT INTO outbox (change, tbl, id, rev, at, data)
       SELECT r.change, 'file', r.id, r.rev, r.at, h.data
       FROM ${here} h JOIN sync_row r ON r.tbl = 'file' AND r.id = h.id
       WHERE ${where.replace(/\bid\b/g, 'h.id')}`,
      values,
    ],
    ...['contact', 'note', 'relative', 'deleted'].map(touch),
  ];
}

/**
 * Relatives believe only what is signed. So before the first of them comes in,
 * everything is sent once more, with a signature.
 */
export async function signEverything(storage: Storage) {
  await storage.executeBatch([
    ['UPDATE sync SET signing = 1', []],
    // The newest state of each row is lined up below. Files have to stay: they
    // may not have been sent at all.
    ["DELETE FROM outbox WHERE tbl <> 'file'", []],
    ...again('1'),
  ]);
}

/** Another phone sent this unsigned, just before it knew better. */
export const signAgain = (storage: Storage, row: string) =>
  storage.executeBatch(again('id = ?', [row]));

export const startSigning = (storage: Storage) =>
  storage.execute('UPDATE sync SET signing = 1');

export async function nextToSend(
  storage: Storage,
  limit: number,
): Promise<{ n: number; change: Change }[]> {
  const { rows } = await storage.execute(
    'SELECT * FROM outbox ORDER BY n LIMIT ?',
    [limit],
  );
  return rows.map(r => ({
    n: Number(r.n),
    change: {
      id: String(r.change),
      tbl: String(r.tbl),
      row: String(r.id),
      rev: Number(r.rev),
      at: String(r.at),
      data: JSON.parse(String(r.data)),
    },
  }));
}

/** Only from the list of what to send. The rows themselves stay. */
export async function forgetSent(storage: Storage, upTo: number) {
  await storage.execute('DELETE FROM outbox WHERE n <= ?', [upTo]);
}

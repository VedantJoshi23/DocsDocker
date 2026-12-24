import type { Scalar } from '@op-engineering/op-sqlite';
import type { Storage } from '../storage/storage';
import { keyOfFile, lock, unlock, type Keys } from './lockbox';
import type { SentChange, StoredChange } from './server';

/** Raised when what is sent changes so much that older apps cannot read it. */
const FORMAT = 1;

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

/** All columns but `id`, and those that relatives must never see. */
const tables: Record<string, { columns: string[]; own: string[] }> = {
  person: {
    columns:
      'is_owner name born blood allergies illnesses medicines abha home way_there added_at changed_at archived_at'.split(
        ' ',
      ),
    own: ['abha'],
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
  },
  contact: {
    columns:
      'person_id name relation phone added_at changed_at removed_at'.split(' '),
    own: [],
  },
  note: {
    columns:
      'person_id section label value added_at changed_at removed_at'.split(' '),
    own: ['section', 'label', 'value'],
  },
  file: {
    columns: 'document_id added_at came_from name type password size'.split(
      ' ',
    ),
    own: [],
  },
};

/** Made by a newer version of the app: this one must wait, not guess. */
export class NewerApp extends Error {}

const label = (account: string, id: string, part: 'body' | 'own') =>
  `${account} ${id} ${part}`;

export function wrap(
  { id, tbl, row, rev, at, data }: Change,
  keys: Keys,
  account: string,
): SentChange {
  const { own } = tables[tbl];
  const open = Object.entries(data).filter(([name]) => !own.includes(name));
  const hidden = Object.entries(data).filter(([name]) => own.includes(name));
  const body = {
    v: FORMAT,
    tbl,
    row,
    rev,
    at,
    data: Object.fromEntries(open),
    ...(tbl === 'file' ? { key: keyOfFile(keys, row) } : {}),
  };
  return {
    id,
    body: lock(body, keys.shared, label(account, id, 'body')),
    secret:
      hidden.length > 0
        ? lock(Object.fromEntries(hidden), keys.own, label(account, id, 'own'))
        : null,
  };
}

const ID = /^[0-9a-f]{32}$/;

export function unwrap(
  { id, body, secret }: StoredChange,
  keys: Keys,
  account: string,
): Change {
  const found = unlock<Omit<Change, 'id'> & { v: number }>(
    body,
    keys.shared,
    label(account, id, 'body'),
  );
  if (found.v > FORMAT) {
    throw new NewerApp();
  }
  const { tbl, row, rev, at } = found;
  if (!(tbl in tables) || !ID.test(row) || !Number.isInteger(rev)) {
    throw new Error('Not a change');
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

function put({ id, tbl, row, rev, at, data }: Change): Command[] {
  const mark: Command = [
    `INSERT INTO sync_row VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (tbl, id) DO UPDATE
     SET rev = excluded.rev, at = excluded.at, change = excluded.change
     WHERE (excluded.rev, excluded.at, excluded.change) > (rev, at, change)`,
    [tbl, row, rev, at, id],
  ];
  if (tbl === 'file') {
    // The file itself is fetched later: see addFetched.
    return [
      [
        `INSERT OR IGNORE INTO waiting_file
         SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM file WHERE id = ?)`,
        [row, data.document_id, JSON.stringify(data), row],
      ],
      mark,
    ];
  }
  const { columns } = tables[tbl];
  return [
    [
      `INSERT INTO ${tbl} (id, ${columns.join(', ')})
       VALUES (${['id', ...columns].map(() => '?').join(', ')})
       ON CONFLICT (id) DO UPDATE
       SET ${columns.map(c => `${c} = excluded.${c}`).join(', ')}
       WHERE ${isNewer}`,
      [
        row,
        ...columns.map(c => data[c] ?? null),
        ...[tbl, row, rev, at, id, tbl, row],
      ],
    ],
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

/** Takes in one change, together with how far the server has been read. */
export async function apply(
  storage: Storage,
  change: Change | null,
  seq: number,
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
    ['UPDATE sync SET seen = ? WHERE seen < ?', [seq, seq]],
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
    ...['contact', 'note'].map(touch),
  ]);
}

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

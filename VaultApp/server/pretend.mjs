/**
 * Answers the app's requests in tests, with the real scripts behind it. Runs in a
 * worker, where each message is one request: see src/family/__tests__.
 */
import { parentPort } from 'node:worker_threads';
import { newPostgres } from './postgres.mjs';

const { db, as, runScript } = await newPostgres();
await runScript('1-sync.sql');

const statuses = { 42501: 403, 23505: 409, '42P01': 404, 42883: 404 };
/** What Supabase calls a missing table and a missing function. */
const codes = { '42P01': 'PGRST205', 42883: 'PGRST202' };

const insert = (table, conflict) => (who, rows) => {
  const names = Object.keys(rows[0]);
  return as(
    who,
    `insert into ${table} (${names}) select ${names}
     from jsonb_populate_recordset(null::public.${table}, $1) ${conflict}`,
    [JSON.stringify(rows)],
  );
};

const requests = {
  'GET account': who => as(who, 'select lock from account'),
  'POST account': (who, body) => insert('account', '')(who, [body]),
  'GET change': (who, _, query) =>
    as(who, 'select * from change where seq > $1 order by seq limit $2', [
      query.get('seq').slice(3),
      query.get('limit'),
    ]),
  'POST change': insert('change', 'on conflict (account, id) do nothing'),
  'GET share': who => as(who, 'select * from share'),
  'POST share': (who, body) => insert('share', '')(who, [body]),
  'POST rpc/end_share': (who, b) => as(who, 'select end_share($1)', [b.which]),
  'POST rpc/changes_of': (who, b) =>
    as(who, 'select * from changes_of($1, $2, $3)', [
      b.whose,
      b.above,
      b.up_to,
    ]),
  'POST rpc/add_for': (who, b) =>
    as(who, 'select add_for($1, $2)', [b.whose, JSON.stringify(b.changes)]),
  'POST file': (who, name) =>
    as(who, "insert into storage.objects values ('vault', $1)", [name]),
  'GET file': async (who, name) => {
    const rows = await as(
      who,
      'select name from storage.objects where name = $1',
      [name],
    );
    if (rows.length === 0) {
      throw Object.assign(new Error('No such file'), { code: '42P01' });
    }
  },
  'POST rpc/erase': async (who, b) =>
    (await as(who, 'select erase($1, $2) as name', [b.ids, b.files])).map(
      row => row.name,
    ),
  'DELETE storage/v1/object/vault': (who, b) =>
    as(
      who,
      `delete from storage.objects where bucket_id = 'vault' and name = any ($1)
       returning name`,
      [b.prefixes],
    ),
  // Not requests: what a test does behind the server's back.
  'DO script': (_, name) => runScript(name),
  'DO sql': async (_, { sql, params }) => (await db.query(sql, params)).rows,
};

// One after another, as every request sets who is asking.
let last = Promise.resolve();
parentPort.on('message', ({ n, method, path, who, body }) => {
  last = last.then(async () => {
    const [what, query] = path.split('?');
    try {
      const answer = await requests[`${method} ${what}`](
        who,
        body,
        new URLSearchParams(query),
      );
      parentPort.postMessage({ n, status: 200, answer });
    } catch (error) {
      parentPort.postMessage({
        n,
        status: statuses[error.code] ?? 400,
        answer: {
          code: codes[error.code] ?? error.code,
          message: error.message,
        },
      });
    }
  });
});

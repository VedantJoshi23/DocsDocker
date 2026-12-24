/**
 * Runs 1-sync.sql in a small Postgres on this computer and tries what each
 * person may and may not do. Needs no network: node server/check.mjs
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
// The parts of Supabase that the script builds on, as wide open as they can be there.
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
  create table storage.objects (bucket_id text, name text, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`);
await db.exec(readFileSync(new URL('1-sync.sql', import.meta.url), 'utf8'));

const asha = '11111111-1111-4111-8111-111111111111';
const ravi = '22222222-2222-4222-8222-222222222222';
await db.query('insert into auth.users values ($1), ($2)', [asha, ravi]);

const as = async (who, sql, params = []) => {
  await db.exec(
    who
      ? `set role authenticated; set request.jwt.claim.sub = '${who}'`
      : "set role anon; set request.jwt.claim.sub = ''",
  );
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
};

let failed = 0;
const report = (what, ok, more = '') => {
  failed += ok ? 0 : 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${more}`}`);
};
const allowed = (what, who, sql, params, right = () => true) =>
  as(who, sql, params).then(
    rows => report(what, right(rows), JSON.stringify(rows)),
    e => report(what, false, e.message),
  );
const refused = (what, who, sql, params) =>
  as(who, sql, params).then(
    () => report(what, false, 'was allowed'),
    e =>
      report(
        what,
        /permission denied|row-level|violates|check/.test(e.message),
        e.message,
      ),
  );
/** Allowed as a question, but nothing may come of it. */
const empty = (what, who, sql) =>
  allowed(what, who, sql, [], rows => rows.length === 0);

const text = 'x'.repeat(60);
const id = n => String(n).padStart(32, '0');
const add = 'insert into change (id, body) values ($1, $2)';

await allowed(
  'a person sets up their account',
  asha,
  'insert into account (lock) values ($1)',
  [text],
);
await allowed(
  'and so does another',
  ravi,
  'insert into account (lock) values ($1)',
  [text],
);
await refused(
  'an account is made only once',
  asha,
  'insert into account (lock) values ($1)',
  [text],
);
await refused(
  'nobody sets up an account for someone else',
  asha,
  'insert into account (id, lock) values ($1, $2)',
  [ravi, text],
);
await allowed('changes are added', asha, `${add}, ($3, $2), ($4, $2)`, [
  id(1),
  text,
  id(2),
  id(3),
]);
await allowed(
  'the same change twice is ignored',
  asha,
  `${add} on conflict (account, id) do nothing`,
  [id(3), text],
);
await allowed('another person can use the same id', ravi, add, [id(1), text]);
await allowed(
  'changes are numbered for each person',
  asha,
  'select id, seq from change order by seq',
  [],
  rows => rows.map(r => `${Number(r.id)}:${r.seq}`).join() === '1:1,2:2,3:3',
);
await allowed(
  'only the own account is seen',
  ravi,
  'select id from account',
  [],
  rows => rows.length === 1 && rows[0].id === ravi,
);
await allowed(
  'only the own changes are seen',
  ravi,
  'select account from change',
  [],
  rows => rows.length === 1 && rows[0].account === ravi,
);
await refused(
  'nobody adds to someone else',
  ravi,
  'insert into change (account, id, body) values ($1, $2, $3)',
  [asha, id(9), text],
);
await refused(
  'nobody chooses a number',
  ravi,
  'insert into change (id, seq, body) values ($1, 99, $2)',
  [id(9), text],
);
await refused(
  'a change is never changed',
  asha,
  'update change set body = $1',
  [text],
);
await refused('a change is never deleted', asha, 'delete from change');
await refused(
  'an account is never changed',
  asha,
  'update account set lock = $1',
  [text],
);
await refused('an account is never deleted', asha, 'delete from account');
await refused('nothing is emptied', asha, 'truncate change');
await refused('strange ids are refused', asha, add, ['../x', text]);
await refused('huge changes are refused', asha, add, [
  id(8),
  'x'.repeat(1000001),
]);
await refused(
  'without a sign-in, accounts are closed',
  null,
  'select * from account',
);
await refused(
  'without a sign-in, changes are closed',
  null,
  'select * from change',
);
await refused('without a sign-in, nothing is added', null, add, [id(7), text]);

const put = "insert into storage.objects values ('vault', $1)";
await allowed('a file goes into the own folder', asha, put, [
  `${asha}/${id(1)}`,
]);
await refused('not into another folder', ravi, put, [`${asha}/${id(2)}`]);
await refused('not beside the folders', ravi, put, [id(2)]);
await refused('not deeper', ravi, put, [`${ravi}/a/${id(2)}`]);
await refused('not without a sign-in', null, put, [`${asha}/${id(3)}`]);
await allowed(
  'the own file is seen',
  asha,
  'select name from storage.objects',
  [],
  rows => rows.length === 1,
);
await empty('nobody else sees it', ravi, 'select name from storage.objects');
await empty('nor without a sign-in', null, 'select name from storage.objects');
await empty(
  'a file is never changed',
  asha,
  "update storage.objects set name = 'x' returning name",
);
await empty(
  'a file is never deleted',
  asha,
  'delete from storage.objects returning name',
);

console.log(failed ? `${failed} FAILED` : 'All rules hold.');
process.exit(failed ? 1 : 0);

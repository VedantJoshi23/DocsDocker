/**
 * Runs the scripts in a small Postgres on this computer and tries what each
 * person may and may not do. Needs no network: node server/check.mjs
 */
import { newPostgres } from './postgres.mjs';

const { db, as, runScript } = await newPostgres();
await runScript('1-sync.sql');

const asha = '11111111-1111-4111-8111-111111111111';
const ravi = '22222222-2222-4222-8222-222222222222';
await db.query('insert into auth.users values ($1), ($2)', [asha, ravi]);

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
        /permission denied|row-level|violates|check|Not signed|Not the nominee/.test(
          e.message,
        ),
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

// From here on, family sharing.
await runScript('2-family.sql');
const meera = '33333333-3333-4333-8333-333333333333';
await db.query('insert into auth.users values ($1)', [meera]);
await as(meera, 'insert into account (lock) values ($1)', [text]);

const sig = 'a'.repeat(128);
const signed =
  'insert into change (id, body, secret, sig) values ($1, $2, $2, $3)';
const share =
  'insert into share (id, relative, nominee, letter) values ($1, $2, $3, $4)';
const read = who => `select * from changes_of('${who}', 0, 500)`;
const addFor = 'select add_for($1, $2::jsonb)';
const entry = (n, more = {}) =>
  JSON.stringify([{ id: id(n), body: text, secret: text, sig, ...more }]);

await allowed('old phones carry on', ravi, add, [id(20), text]);
await allowed('a signed change is added', asha, signed, [id(20), text, sig]);
await refused('after that, unsigned ones are not', asha, add, [id(21), text]);
await refused('nor strange signatures', asha, signed, [id(21), text, 'x']);
await refused(
  'nobody names another author',
  asha,
  'insert into change (id, body, sig, author) values ($1, $2, $3, $4)',
  [id(21), text, sig, ravi],
);
await empty('without a share, nothing is read', ravi, read(asha));
await refused('nor added', ravi, addFor, [asha, entry(30)]);
await refused(
  'nobody shares what is not theirs',
  ravi,
  'insert into share (owner, id, relative, nominee, letter) values ($1, $2, $3, false, $4)',
  [asha, id(1), ravi, text],
);
await refused('nobody shares with themselves', asha, share, [
  id(1),
  asha,
  false,
  text,
]);
await allowed('a person shares with a relative', asha, share, [
  id(1),
  ravi,
  false,
  text,
]);
await refused('only once', asha, share, [id(2), ravi, false, text]);
for (const who of [asha, ravi]) {
  await allowed(
    'both sides see the share',
    who,
    'select letter from share',
    [],
    rows => rows.length === 1,
  );
}
await empty('nobody else does', meera, 'select * from share');
await allowed(
  'the relative reads the changes, without the second part',
  ravi,
  read(asha),
  [],
  rows => rows.length === 4 && rows.every(r => r.secret === null && r.body),
);
await allowed(
  'from where they stopped, and not too many',
  ravi,
  `select * from changes_of('${asha}', 1, 2)`,
  [],
  rows => rows.map(r => r.seq).join() === '2,3',
);
await allowed(
  'the own changes stay the own changes',
  ravi,
  'select account from change',
  [],
  rows => rows.length === 2 && rows.every(r => r.account === ravi),
);
await empty('it does not work the other way round', asha, read(ravi));
await empty('nor for anybody else', meera, read(asha));
await refused('nor without a sign-in', null, read(asha));
await refused('a relative adds nothing', ravi, addFor, [asha, entry(30)]);
await refused(
  'not past the function either',
  ravi,
  'insert into change (account, id, body, sig) values ($1, $2, $3, $4)',
  [asha, id(30), text, sig],
);
await allowed(
  'a relative sees the files',
  ravi,
  'select name from storage.objects',
  [],
  rows => rows.length === 1,
);
await empty('others do not', meera, 'select name from storage.objects');
await refused('a relative adds no file', ravi, put, [`${asha}/${id(30)}`]);
await refused(
  'a share is never changed',
  asha,
  'update share set nominee = true',
);
await refused('nor deleted', asha, 'delete from share');
await allowed('a relative cannot end it', ravi, 'select end_share($1)', [
  id(1),
]);
await allowed(
  'so it still holds',
  asha,
  'select * from share where ended_at is null',
  [],
  rows => rows.length === 1,
);

await allowed('the owner ends it', asha, 'select end_share($1)', [id(1)]);
await empty('then nothing is read', ravi, read(asha));
await empty('and no file seen', ravi, 'select name from storage.objects');
await refused('an ended share cannot come back', asha, share, [
  id(1),
  ravi,
  false,
  text,
]);
await allowed('but a new one can start, as nominee', asha, share, [
  id(2),
  ravi,
  true,
  text,
]);
await refused('there is one nominee', asha, share, [id(3), meera, true, text]);
await allowed('and any number of relatives', asha, share, [
  id(3),
  meera,
  false,
  text,
]);
await allowed(
  'the nominee gets the second part',
  ravi,
  read(asha),
  [],
  rows => rows.length === 4 && rows[3].secret === text,
);
await allowed('the nominee adds a change', ravi, addFor, [asha, entry(30)]);
await allowed('twice does no harm', ravi, addFor, [asha, entry(30)]);
await refused('it has to be signed', ravi, addFor, [
  asha,
  entry(31, { sig: null }),
]);
await refused('and have a proper id', ravi, addFor, [
  asha,
  entry(31, { id: 'x' }),
]);
await allowed(
  'everybody sees who it came from',
  meera,
  read(asha),
  [],
  rows =>
    rows.length === 5 &&
    rows[4].author === ravi &&
    Number(rows[4].seq) === 5 &&
    rows.slice(0, 4).every(r => r.author === null),
);
await allowed('the nominee adds a file', ravi, put, [`${asha}/${id(30)}`]);
await refused('only in that folder', ravi, put, [`${meera}/${id(30)}`]);
await refused('and only a proper one', ravi, put, [`${asha}/x`]);
await empty(
  'the nominee changes no file',
  ravi,
  "update storage.objects set name = 'x' returning name",
);
await refused(
  'the nominee shares nothing on',
  ravi,
  'insert into share (owner, id, relative, nominee, letter) values ($1, $2, $3, false, $4)',
  [asha, id(9), meera, text],
);
await allowed('nor ends anything', ravi, 'select end_share($1)', [id(3)]);
await allowed(
  'the other share still holds',
  meera,
  'select * from share where ended_at is null',
  [],
  rows => rows.length === 1,
);

// Deleting for ever.
const remove =
  'delete from storage.objects where name = any ($1) returning name';
const erase = 'select erase($1, $2) as name';
const mine = 'select id, seq from change order by seq';
const file = `${asha}/${id(40)}`;
await allowed('a file is there', asha, put, [file]);
await empty(
  'before the third script nobody removes a file',
  asha,
  'delete from storage.objects returning name',
);
await runScript('3-delete.sql');
await allowed(
  'a nominee removes no file',
  ravi,
  remove,
  [[file]],
  rows => rows.length === 0,
);
await allowed(
  'nor does a relative',
  meera,
  remove,
  [[file]],
  rows => rows.length === 0,
);
const before = await as(asha, mine);
await allowed('a nominee asks to remove entries', ravi, erase, [
  before.map(r => r.id),
  [],
]);
await allowed(
  'and nothing of the owner is gone',
  asha,
  mine,
  [],
  rows => rows.length === before.length,
);
await allowed(
  'the owner is told that a file is still there',
  asha,
  erase,
  [[], [id(40), id(41)]],
  rows => rows.length === 1 && rows[0].name === id(40),
);
await allowed(
  'the owner removes their file',
  asha,
  remove,
  [[file]],
  rows => rows.length === 1,
);
await allowed(
  'and is told that it is gone',
  asha,
  erase,
  [[], [id(40)]],
  rows => rows.length === 0,
);
await allowed('the owner removes all their entries', asha, erase, [
  before.map(r => r.id),
  [],
]);
await allowed(
  'but the newest stays, so that no number is given out twice',
  asha,
  mine,
  [],
  rows => rows.length === 1 && rows[0].seq === before[before.length - 1].seq,
);
await refused('entries are not deleted directly', asha, 'delete from change');
await refused('a stranger erases nothing', null, erase, [[], []]);

console.log(failed ? `${failed} FAILED` : 'All rules hold.');
process.exit(failed ? 1 : 0);

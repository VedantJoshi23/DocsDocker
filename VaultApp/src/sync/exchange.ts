import type { Storage } from '../storage/storage';
import {
  addFetched,
  apply,
  forgetSent,
  NewerApp,
  nextToSend,
  startNoting,
  unwrap,
  waitingFiles,
  wrap,
  type Change,
} from './changes';
import { keyOfFile, type Keys } from './lockbox';
import {
  addChanges,
  fetchFile,
  readChanges,
  renew,
  sendFile,
  ServerError,
  type Session,
} from './server';

const PAGE = 200;
const SEND_AT_ONCE = 50;
const EARLY_MS = 60_000;

export interface Account {
  id: string;
  email: string;
  keys: Keys;
  session: Session | null;
  /** False until everything from the account is here and changes are noted. */
  watching: boolean;
  seen: number;
  syncedAt: string | null;
}

export async function readAccount(storage: Storage): Promise<Account | null> {
  const { rows } = await storage.execute('SELECT * FROM sync');
  const [row] = rows;
  return row.account == null
    ? null
    : {
        id: String(row.account),
        email: String(row.email),
        keys: JSON.parse(String(row.keys)),
        session: row.session == null ? null : JSON.parse(String(row.session)),
        watching: row.watching === 1,
        seen: Number(row.seen),
        syncedAt: row.synced_at == null ? null : String(row.synced_at),
      };
}

export const keepSession = (storage: Storage, session: Session | null) =>
  storage.execute('UPDATE sync SET session = ?', [
    session && JSON.stringify(session),
  ]);

export const keepAccount = (
  storage: Storage,
  email: string,
  keys: Keys,
  session: Session,
) =>
  storage.execute(
    'UPDATE sync SET account = ?, email = ?, keys = ?, session = ?',
    [session.account, email, JSON.stringify(keys), JSON.stringify(session)],
  );

export async function howMuchIsLeft(storage: Storage) {
  const { rows } = await storage.execute(
    `SELECT (SELECT count(*) FROM outbox) AS toSend,
       (SELECT count(*) FROM waiting_file) AS toFetch`,
  );
  return { toSend: Number(rows[0].toSend), toFetch: Number(rows[0].toFetch) };
}

export interface Outcome {
  /** Something on this phone is different now. */
  changed: boolean;
  /** Entries that were damaged on the way, or are not ours. They are skipped. */
  unreadable: number;
}

/** Sends what is new here, then fetches what is new elsewhere. */
export async function exchange(storage: Storage): Promise<Outcome> {
  const account = await readAccount(storage);
  if (!account?.session) {
    throw new ServerError('signedOut');
  }
  const { id, keys } = account;
  let session = account.session;
  const outcome: Outcome = { changed: false, unreadable: 0 };

  const refresh = async () => {
    try {
      session = await renew(session);
      await keepSession(storage, session);
    } catch (error) {
      if (error instanceof ServerError && error.trouble === 'signedOut') {
        await keepSession(storage, null);
      }
      throw error;
    }
  };
  /** Renews the sign-in when it runs out, once for each request. */
  const signedIn = async <T>(ask: (access: string) => Promise<T>) => {
    if (session.until - Date.now() < EARLY_MS) {
      await refresh();
    }
    try {
      return await ask(session.access);
    } catch (error) {
      if (!(error instanceof ServerError) || error.trouble !== 'signedOut') {
        throw error;
      }
      await refresh();
      return ask(session.access);
    }
  };

  const push = async () => {
    for (;;) {
      const waiting = await nextToSend(storage, SEND_AT_ONCE);
      if (waiting.length === 0) {
        return;
      }
      // A file goes first and its entry after it, so that no phone hears of a
      // file that is not there.
      const at = waiting.findIndex(({ change }) => change.tbl === 'file');
      const now =
        at === 0
          ? waiting.slice(0, 1)
          : waiting.slice(0, at < 0 ? undefined : at);
      if (at === 0) {
        const { row } = now[0].change;
        const { rows } = await storage.execute(
          'SELECT data FROM file WHERE id = ?',
          [row],
        );
        const data = rows[0].data as ArrayBuffer;
        await signedIn(access =>
          sendFile(access, `${id}/${row}`, keyOfFile(keys, row), data),
        );
      }
      await signedIn(access =>
        addChanges(
          access,
          now.map(({ change }) => wrap(change, keys, id)),
        ),
      );
      await forgetSent(storage, now[now.length - 1].n);
    }
  };

  const pull = async (joining: boolean) => {
    let after = account.seen;
    for (;;) {
      const page = await signedIn(access => readChanges(access, after, PAGE));
      for (const stored of page) {
        let change: Change | null = null;
        try {
          change = unwrap(stored, keys, id);
        } catch (error) {
          if (error instanceof NewerApp) {
            throw error;
          }
          outcome.unreadable++;
        }
        await apply(storage, change, stored.seq, joining);
        outcome.changed = true;
        after = stored.seq;
      }
      if (page.length < PAGE) {
        return;
      }
    }
  };

  if (!account.watching) {
    await pull(true);
    await startNoting(storage, id, keys);
    account.seen = (await readAccount(storage))!.seen;
  }
  await push();
  await pull(false);
  // Taking something in can change something here: see putOwner.
  await push();

  let missing: ServerError | null = null;
  for (const file of await waitingFiles(storage)) {
    try {
      const data = await signedIn(access =>
        fetchFile(access, `${id}/${file}`, keyOfFile(keys, file)),
      );
      await addFetched(storage, file, data);
      outcome.changed = true;
    } catch (error) {
      if (!(error instanceof ServerError) || error.trouble !== 'other') {
        throw error;
      }
      // One bad file must not keep the others away. It is tried again next time.
      missing = error;
    }
  }
  await storage.execute('UPDATE sync SET synced_at = ?', [
    new Date().toISOString(),
  ]);
  if (missing) {
    throw missing;
  }
  return outcome;
}

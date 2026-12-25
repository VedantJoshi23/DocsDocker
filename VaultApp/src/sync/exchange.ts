import { randomHex } from '../lock/random';
import type { VaultKey } from '../lock/vaultKey';
import native from '../native/NativeVaultSync';
import type { Storage } from '../storage/storage';
import {
  addFetched,
  apply,
  asHelper,
  forgetSent,
  isSignedBy,
  NewerApp,
  nextToSend,
  sayDeletedAgain,
  signAgain,
  startNoting,
  startSigning,
  unwrap,
  waitingFiles,
  wrap,
  type Change,
} from './changes';
import { openLetter, writeLetter } from './letter';
import { identityOf, keyOfFile, type Identity, type Keys } from './lockbox';
import {
  addChanges,
  addChangesFor,
  addShare,
  checkSession,
  erase,
  endShare,
  fetchFile,
  readChanges,
  readChangesOf,
  readShares,
  removeFiles,
  renew,
  sendFile,
  ServerError,
  type SentChange,
  type Session,
  type Share,
  type StoredChange,
} from './server';

const PAGE = 200;
const SEND_AT_ONCE = 50;
const EARLY_MS = 60_000;

export interface Account {
  id: string;
  email: string;
  keys: Keys;
  session: Session | null;
  /** From another phone. The vault stays covered until the person signs in. */
  loggedOut: boolean;
  /** False until everything from the account is here and changes are noted. */
  watching: boolean;
  seen: number;
  syncedAt: string | null;
  signing: boolean;
  signedSeen: boolean;
  /** Only in the vault of a relative. */
  ownerKey: string | null;
}

export async function readAccount(storage: Storage): Promise<Account | null> {
  const { rows } = await storage.execute(
    `SELECT *, EXISTS (SELECT 1 FROM setting WHERE name = 'logged_out') AS logged_out
     FROM sync`,
  );
  const [row] = rows;
  return row.account == null
    ? null
    : {
        id: String(row.account),
        email: String(row.email),
        keys: JSON.parse(String(row.keys)),
        session: row.session == null ? null : JSON.parse(String(row.session)),
        loggedOut: row.logged_out === 1,
        watching: row.watching === 1,
        seen: Number(row.seen),
        syncedAt: row.synced_at == null ? null : String(row.synced_at),
        signing: row.signing === 1,
        signedSeen: row.signed_seen === 1,
        ownerKey: row.owner_key == null ? null : String(row.owner_key),
      };
}

export const keepSession = (
  storage: Storage,
  session: Session | null,
  loggedOut = false,
) =>
  storage.executeBatch([
    ['UPDATE sync SET session = ?', [session && JSON.stringify(session)]],
    loggedOut
      ? ["INSERT OR IGNORE INTO setting VALUES ('logged_out', 'yes')"]
      : ["DELETE FROM setting WHERE name = 'logged_out'"],
  ]);

/** Closes the vault here if the error says that another phone logged this one out. */
export async function noteEnd(storage: Storage, error: unknown) {
  if (error instanceof ServerError && error.trouble === 'loggedOut') {
    await keepSession(storage, null, true);
  }
  return error;
}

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
       (SELECT count(*) FROM waiting_file) AS toFetch,
       (SELECT count(DISTINCT document_id) FROM to_erase) AS toErase`,
  );
  const [{ toSend, toFetch, toErase }] = rows;
  return {
    toSend: Number(toSend),
    toFetch: Number(toFetch),
    toErase: Number(toErase),
  };
}

/** Null before the 12 words exist. */
export async function readIdentity(
  storage: Storage,
  account: string,
): Promise<Identity | null> {
  const { rows } = await storage.execute(
    "SELECT value FROM setting WHERE name = 'recovery_words'",
  );
  return rows.length > 0 ? identityOf(String(rows[0].value), account) : null;
}

/** Where the vaults of relatives are kept on this phone. */
export interface Shelf {
  open: (vault: VaultKey) => Promise<Storage>;
  /** Takes the whole file away. */
  drop: (vault: VaultKey) => Promise<void>;
}

export interface Outcome {
  /** Something on this phone is different now. */
  changed: boolean;
  /** Entries that were damaged on the way, or are not ours. They are skipped. */
  unreadable: number;
  /** Whether 2-family.sql has been run. Null if nobody knows. */
  family: boolean | null;
  /** Whether 3-delete.sql has been run. Null if it was not needed. */
  erases: boolean | null;
  /** Relatives who stopped sharing with this person. */
  gone: string[];
}

/** One person's list of changes on the server. */
interface List {
  account: string;
  keys: Keys;
  mine: boolean;
  /** What the person's own signatures fit. */
  signKey: () => string;
  read: (after: number) => Promise<StoredChange[]>;
  send: (changes: SentChange[]) => Promise<unknown>;
}

/** Whose signature is under it. Null if that person may not have made it. */
async function whoSigned(
  storage: Storage,
  list: List,
  change: StoredChange,
): Promise<{ helper: string | null } | null> {
  const { account } = list;
  const author = change.author ?? account;
  if (author === account) {
    return isSignedBy(list.signKey(), change, account)
      ? { helper: null }
      : null;
  }
  // The owner's own signed changes, earlier in this list, say who is nominee.
  const { rows } = await storage.execute(
    `SELECT DISTINCT sign_key FROM relative
     WHERE account = ? AND nominee = 1 AND ended_there = 0`,
    [author],
  );
  return rows.some(r => isSignedBy(String(r.sign_key), change, account))
    ? { helper: author }
    : null;
}

/** Sends what is new here, then fetches what is new elsewhere. */
export async function exchange(
  storage: Storage,
  shelf: Shelf | null = null,
): Promise<Outcome> {
  const account = await readAccount(storage);
  if (!account?.session) {
    throw new ServerError('signedOut');
  }
  const { id, keys } = account;
  let session = account.session;
  const me = await readIdentity(storage, id);
  const outcome: Outcome = {
    changed: false,
    unreadable: 0,
    family: null,
    erases: null,
    gone: [],
  };

  const refresh = async () => {
    try {
      session = await renew(session);
      await keepSession(storage, session);
    } catch (error) {
      if (error instanceof ServerError && error.trouble === 'signedOut') {
        await keepSession(storage, null);
      }
      throw await noteEnd(storage, error);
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

  const push = async (vault: Storage, list: List) => {
    let { signing } = (await readAccount(vault))!;
    for (;;) {
      const waiting = await nextToSend(vault, SEND_AT_ONCE);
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
      // A later turn only has its entry signed: the server has the file.
      if (at === 0 && now[0].change.rev === 1) {
        const { row } = now[0].change;
        const { rows } = await vault.execute(
          'SELECT data FROM file WHERE id = ?',
          [row],
        );
        if (rows.length === 0) {
          continue; // Deleted a moment ago, and off the list with it.
        }
        const data = rows[0].data as ArrayBuffer;
        await signedIn(access =>
          sendFile(
            access,
            `${list.account}/${row}`,
            keyOfFile(list.keys, row),
            data,
          ),
        );
      }
      const signer = signing && me ? me.sign : null;
      try {
        await list.send(
          now.map(({ change }) =>
            wrap(change, list.keys, list.account, signer),
          ),
        );
      } catch (error) {
        const unsigned =
          error instanceof ServerError && error.trouble === 'unsigned';
        if (!unsigned || signer || !me) {
          throw error;
        }
        // Another phone of this person has begun to share.
        await startSigning(vault);
        signing = true;
        continue;
      }
      await forgetSent(vault, now[now.length - 1].n);
    }
  };

  const pull = async (vault: Storage, list: List, joining: boolean) => {
    let { seen: after, signing, signedSeen } = (await readAccount(vault))!;
    for (;;) {
      const page = await list.read(after);
      for (const stored of page) {
        const signed = !!stored.sig;
        // Before anybody was allowed to look, changes were not signed.
        const by = signed
          ? await whoSigned(vault, list, stored)
          : list.mine && !signedSeen && !stored.author
          ? { helper: null }
          : null;
        let change: Change | null = null;
        try {
          change = by && unwrap(stored, list.keys, list.account);
          if (change && by!.helper) {
            change = await asHelper(vault, change);
          }
        } catch (error) {
          if (error instanceof NewerApp) {
            throw error;
          }
        }
        // A relative cannot trust what came before the signatures, and does not
        // need it: all of it comes again.
        if (change === null && (list.mine || signed)) {
          outcome.unreadable++;
        }
        const arrived = {
          seq: stored.seq,
          signed: signed && by !== null && !by.helper,
          helper: by?.helper,
        };
        try {
          await apply(vault, change, arrived, joining);
        } catch (error) {
          // A nominee's mistake must not stop everything after it.
          if (!arrived.helper) {
            throw error;
          }
          outcome.unreadable++;
          await apply(vault, null, arrived, joining);
        }
        if (change && !signed && signing && !signedSeen) {
          await signAgain(vault, change.row);
        }
        if (arrived.signed) {
          signing = signedSeen = true;
        }
        outcome.changed = true;
        after = stored.seq;
      }
      if (page.length < PAGE) {
        return;
      }
    }
  };

  /** One bad file must not keep the others away. It is tried again next time. */
  const fetchFiles = async (vault: Storage, list: List) => {
    let missing: ServerError | null = null;
    for (const file of await waitingFiles(vault)) {
      try {
        const data = await signedIn(access =>
          fetchFile(
            access,
            `${list.account}/${file}`,
            keyOfFile(list.keys, file),
          ),
        );
        await addFetched(vault, file, data);
        outcome.changed = true;
      } catch (error) {
        if (!(error instanceof ServerError) || error.trouble !== 'other') {
          throw error;
        }
        missing = error;
      }
    }
    await vault.execute('UPDATE sync SET synced_at = ?', [
      new Date().toISOString(),
    ]);
    return missing;
  };

  /**
   * Takes deleted documents off the server: their files, and every entry about
   * them. Each of the person's phones does this, so that it does not hang on one.
   */
  const sweep = async () => {
    // Not before the server knows that they are deleted.
    const { rows: gone } = await storage.execute(
      `SELECT DISTINCT document_id AS id FROM to_erase WHERE document_id NOT IN
         (SELECT id FROM outbox WHERE tbl = 'deleted')`,
    );
    if (gone.length === 0) {
      return;
    }
    const documents = new Set(gone.map(row => String(row.id)));
    const entries: string[] = [];
    let newest: string | null = null;
    for (let after = 0; ; ) {
      const page = await own.read(after);
      for (const stored of page) {
        after = stored.seq;
        newest = null;
        let change: Change;
        try {
          change = unwrap(stored, keys, id);
        } catch {
          continue;
        }
        const { tbl, row, data } = change;
        const about = tbl === 'file' ? String(data.document_id) : row;
        if (['document', 'file'].includes(tbl) && documents.has(about)) {
          entries.push(stored.id);
          newest = about;
          // Noted first: without its entry nobody would find the file again.
          await storage.execute(
            'INSERT OR IGNORE INTO to_erase VALUES (?, ?)',
            [row, about],
          );
        }
      }
      if (page.length < PAGE) {
        break;
      }
    }
    if (newest !== null) {
      // The server never removes its newest entry, so something has to follow.
      await sayDeletedAgain(storage, newest);
      await push(storage, own);
    }
    const { rows } = await storage.execute('SELECT * FROM to_erase');
    const files = rows
      .filter(row => documents.has(String(row.document_id)))
      .map(row => String(row.id));
    for (let i = 0; i < files.length; i += PAGE) {
      const some = files.slice(i, i + PAGE);
      await signedIn(access =>
        removeFiles(
          access,
          some.map(file => `${id}/${file}`),
        ),
      );
    }
    const left = await signedIn(access => erase(access, entries, files));
    if (left.length > 0) {
      throw new ServerError('other');
    }
    await storage.executeBatch(
      files.map(file => ['DELETE FROM to_erase WHERE id = ?', [file]]),
    );
  };

  /** Brings the server in line with whom this person wants to share with. */
  const giveKeys = async (shares: Share[]) => {
    const { rows } = await storage.execute(
      `SELECT * FROM relative ORDER BY ended_at IS NULL, added_at`,
    );
    const { rows: owners } = await storage.execute(
      'SELECT name FROM person WHERE is_owner = 1',
    );
    for (const row of rows) {
      const share = shares.find(s => s.owner === id && s.id === row.id);
      if (row.ended_at != null) {
        if (share && share.ended_at === null) {
          await signedIn(access => endShare(access, share.id));
        }
      } else if (!share && owners.length > 0) {
        const place = {
          owner: id,
          id: String(row.id),
          relative: String(row.account),
          nominee: row.nominee === 1,
        };
        const letter = writeLetter(
          me!,
          { box: String(row.box_key), invite: String(row.invite) },
          place,
          String(owners[0].name),
          keys,
        );
        const { relative, nominee } = place;
        await signedIn(access =>
          addShare(access, { id: place.id, relative, nominee, letter }),
        );
      }
    }
  };

  /** The vaults that relatives let this person see. */
  const visit = async (shares: Share[], beside: Shelf) => {
    const given = shares.filter(s => s.relative === id && s.ended_at === null);
    const { rows } = await storage.execute('SELECT * FROM family_vault');
    for (const row of rows) {
      if (!given.some(s => s.id === row.share && s.owner === row.account)) {
        await beside.drop({ name: String(row.file), key: String(row.key) });
        await storage.execute('DELETE FROM family_vault WHERE account = ?', [
          row.account,
        ]);
        outcome.changed = true;
        // With another permission it comes back in a moment.
        if (!given.some(s => s.owner === row.account)) {
          outcome.gone.push(String(row.name));
        }
      }
    }
    let missing: ServerError | null = null;
    for (const share of given) {
      const known = rows.find(r => r.share === share.id);
      const file = known
        ? { name: String(known.file), key: String(known.key) }
        : { name: `family-${randomHex(8)}`, key: randomHex(32) };
      const vault = await beside.open(file);
      if (!known) {
        try {
          const { name, sign, keys: theirs } = openLetter(me!, share);
          await vault.execute(
            `UPDATE sync SET account = ?, email = '', keys = ?, owner_key = ?,
               watching = ?, signing = 1, signed_seen = 1`,
            [share.owner, JSON.stringify(theirs), sign, share.nominee ? 1 : 0],
          );
          await storage.execute(
            'INSERT INTO family_vault VALUES (?, ?, ?, ?, ?, ?)',
            [
              share.owner,
              share.id,
              name,
              share.nominee ? 1 : 0,
              file.name,
              file.key,
            ],
          );
          outcome.changed = true;
        } catch {
          // Not from somebody who has seen my code.
          await beside.drop(file);
          outcome.unreadable++;
          continue;
        }
      }
      const theirs = (await readAccount(vault))!;
      const list: List = {
        account: share.owner,
        keys: theirs.keys,
        mine: false,
        signKey: () => theirs.ownerKey!,
        read: after =>
          signedIn(access => readChangesOf(access, share.owner, after, PAGE)),
        send: changes =>
          signedIn(access => addChangesFor(access, share.owner, changes)),
      };
      try {
        if (share.nominee) {
          await push(vault, list);
        }
        await pull(vault, list, false);
        missing = (await fetchFiles(vault, list)) ?? missing;
      } catch (error) {
        // Ended a moment ago, for example. The other vaults go on.
        if (!(error instanceof ServerError) || error.trouble !== 'other') {
          throw error;
        }
        missing = error;
      }
    }
    return missing;
  };

  const own: List = {
    account: id,
    keys,
    mine: true,
    signKey: () => native!.signKey(me!.sign),
    read: after => signedIn(access => readChanges(access, after, PAGE)),
    send: changes => signedIn(access => addChanges(access, changes)),
  };
  // Before anything is sent or fetched.
  await signedIn(checkSession).catch(async error => {
    throw await noteEnd(storage, error);
  });
  if (!account.watching) {
    await pull(storage, own, true);
    await startNoting(storage, id, keys);
  }
  await push(storage, own);
  await pull(storage, own, false);
  // Taking something in can change something here: see putOwner.
  await push(storage, own);
  let missing = await fetchFiles(storage, own);
  try {
    await sweep();
  } catch (error) {
    if (!(error instanceof ServerError)) {
      throw error;
    }
    if (error.trouble === 'notPrepared') {
      outcome.erases = false;
    } else if (error.trouble === 'other') {
      missing = error;
    } else {
      throw error;
    }
  }

  if (shelf && me) {
    try {
      const shares = await signedIn(readShares);
      outcome.family = true;
      await giveKeys(shares);
      missing = (await visit(shares, shelf)) ?? missing;
    } catch (error) {
      if (!(error instanceof ServerError) || error.trouble !== 'notPrepared') {
        throw error;
      }
      outcome.family = false;
    }
  }
  if (missing) {
    throw missing;
  }
  return outcome;
}

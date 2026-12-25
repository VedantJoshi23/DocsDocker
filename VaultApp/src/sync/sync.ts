import { AppState } from 'react-native';
import { create } from 'zustand';
import { keepCards } from '../emergency/card';
import { loadFamily, useFamily } from '../family/family';
import { firstName } from '../family/shown';
import {
  dropBeside,
  openBeside,
  openedStorage,
  removeVaults,
  useLock,
} from '../lock/lockStore';
import files from '../native/NativeVaultFiles';
import reminders from '../native/NativeVaultReminders';
import type { Storage } from '../storage/storage';
import { loadBackup, useBackup } from '../vault/backup';
import { loadDocuments } from '../vault/documents';
import { say } from '../vault/message';
import { loadPeople } from '../vault/people';
import { loadPlaces } from '../vault/places';
import { askForReminders } from '../vault/reminders';
import { NewerApp } from './changes';
import {
  exchange,
  howMuchIsLeft,
  keepAccount,
  keepSession,
  noteEnd,
  readAccount,
} from './exchange';
import { keyOfWords, lock, newKeys, unlock, type Keys } from './lockbox';
import {
  addLock,
  endSessions,
  hasServer,
  readLock,
  ServerError,
  signIn,
  type Session,
  type Trouble,
} from './server';

const LOOK_MS = 30_000;
const FETCH_MS = 3 * 60_000;

export type Problem = Trouble | 'newerApp' | 'otherAccount' | 'unsent';

interface SyncState {
  loaded: boolean;
  /**
   * `off`: no account on this phone. `write`: a new account, but the 12 words
   * are not on paper yet. `words`: the account is locked with words from another
   * phone. `on`: this phone belongs to the account.
   */
  stage: 'off' | 'write' | 'words' | 'on';
  email: string | null;
  account: string | null;
  signedIn: boolean;
  /** From another phone. Nothing of the vault may show until they sign in. */
  loggedOut: boolean;
  busy: boolean;
  at: string | null;
  toSend: number;
  toFetch: number;
  /** Deleted documents that the server still has. */
  toErase: number;
  problem: Problem | null;
  /** The other phones were just logged out from here. */
  othersOut: boolean;
  /** Entries on the server that could not be read. */
  unreadable: number;
  /** Whether the server can do family sharing. Null until it was asked. */
  family: boolean | null;
  /** False once the server turned out not to be ready for deleting. */
  erases: boolean | null;
}

const nothing: SyncState = {
  loaded: false,
  stage: 'off',
  email: null,
  account: null,
  signedIn: false,
  loggedOut: false,
  busy: false,
  at: null,
  toSend: 0,
  toFetch: 0,
  toErase: 0,
  problem: null,
  othersOut: false,
  unreadable: 0,
  family: null,
  erases: null,
};

export const useSync = create<SyncState>(() => nothing);

/** Signed in, but not part of the account yet. Only in memory. */
let joining: { email: string; session: Session; lock: string | null } | null =
  null;

async function look(storage: Storage) {
  const account = await readAccount(storage);
  useSync.setState({
    loaded: true,
    ...(account
      ? {
          stage: 'on',
          email: account.email,
          account: account.id,
          signedIn: account.session !== null,
          loggedOut: account.loggedOut,
          at: account.syncedAt,
        }
      : {}),
    ...(await howMuchIsLeft(storage)),
  });
  return account;
}

const problemOf = (error: unknown): Problem =>
  error instanceof ServerError
    ? error.trouble
    : error instanceof NewerApp
    ? 'newerApp'
    : 'other';

const shelf = { open: openBeside, drop: dropBeside };

let running: Promise<void> | null = null;

async function run() {
  const storage = openedStorage();
  /** The vault may be closed at any moment, and then nothing of it may stay. */
  const stillOpen = () => useLock.getState().status === 'open';
  useSync.setState({ busy: true, problem: null });
  let problem: Problem | null = null;
  // Also after a failure: part of it may have arrived.
  let changed = true;
  try {
    const outcome = await exchange(storage, shelf);
    const { unreadable, family, erases, gone } = outcome;
    changed = outcome.changed;
    if (stillOpen()) {
      useSync.setState({ family, erases });
      gone.forEach(name =>
        say(`${firstName(name)} does not share their vault with you any more`),
      );
    }
    if (unreadable > 0 && stillOpen()) {
      useSync.setState(s => ({ unreadable: s.unreadable + unreadable }));
    }
  } catch (error) {
    problem = problemOf(error);
  }
  if (stillOpen()) {
    if (changed) {
      // First, as the vault on the screen may be gone.
      await loadFamily();
      await Promise.all([loadDocuments(), loadPeople(), loadPlaces()]);
    }
    await look(storage);
    useSync.setState({ busy: false, problem });
  }
}

/** One exchange at a time. */
export function syncNow(): Promise<void> {
  running ??= run()
    .catch(() => {})
    .finally(() => {
      running = null;
    });
  return running;
}

/** Not in three minutes, if there is an account at all. */
export function syncSoon() {
  const { stage, signedIn } = useSync.getState();
  if (stage === 'on' && signedIn) {
    syncNow();
  }
}

async function join(keys: Keys) {
  const { email, session } = joining!;
  await keepAccount(openedStorage(), email, keys, session);
  joining = null;
  await look(openedStorage());
  syncNow();
  // Documents with an expiry date may be on their way to this phone.
  askForReminders().catch(() => {});
}

const lockLabel = (account: string) => `${account} lock`;

const opened = (text: string, words: string, account: string) =>
  unlock<Keys>(text, keyOfWords(words, account), lockLabel(account));

/** Goes as far as it can without asking the person for anything. */
async function carryOn() {
  const { session } = joining!;
  const { words, written } = useBackup.getState();
  const text = (joining!.lock ??= await readLock(session.access));
  if (text !== null) {
    // After a restored backup the words are here already.
    try {
      await join(opened(text, words!, session.account));
    } catch (error) {
      if (joining === null) {
        throw error;
      }
      useSync.setState({ stage: 'words' });
    }
  } else if (words === null || !written) {
    useSync.setState({ stage: 'write' });
  } else {
    const keys = newKeys();
    const mine = lock(
      keys,
      keyOfWords(words, session.account),
      lockLabel(session.account),
    );
    if (await addLock(session.access, mine)) {
      await join(keys);
    } else {
      joining!.lock = await readLock(session.access);
      useSync.setState({ stage: 'words' });
    }
  }
}

async function trying(work: () => Promise<Problem | void>) {
  // It compares by itself at any moment. That must not swallow what they asked for.
  await running;
  if (useSync.getState().busy) {
    return;
  }
  useSync.setState({ busy: true, problem: null, othersOut: false });
  let problem: Problem | null = null;
  try {
    problem = (await work()) ?? null;
  } catch (error) {
    problem = problemOf(error);
    if (joining && problem === 'signedOut') {
      // It took too long. Signing in again is all it needs.
      giveUp();
    }
  }
  // A first exchange may be running by now, and says itself when it is done.
  useSync.setState(running ? {} : { busy: false, problem });
}

export const connect = (email: string, password: string) =>
  trying(async () => {
    const session = await signIn(email.trim(), password);
    const account = await readAccount(openedStorage());
    if (account) {
      if (account.id !== session.account) {
        return 'otherAccount';
      }
      await keepSession(openedStorage(), session);
      await look(openedStorage());
      syncNow();
      return;
    }
    joining = { email: email.trim(), session, lock: null };
    await carryOn();
  });

/** The words are on paper now. */
export const finishSetup = () => trying(carryOn);

/** False if these words belong to something else. */
export async function openWith(words: string): Promise<boolean> {
  const { lock: text, session } = joining!;
  let keys: Keys;
  try {
    keys = opened(text!, words, session.account);
  } catch {
    return false;
  }
  await trying(async () => {
    // One paper for everything: from now on they open this phone's backups too.
    await openedStorage().executeBatch([
      ...[
        ['recovery_words', words],
        ['words_written', 'yes'],
      ].map((pair): [string, string[]] => [
        `INSERT INTO setting VALUES (?, ?)
         ON CONFLICT (name) DO UPDATE SET value = excluded.value`,
        pair,
      ]),
    ]);
    await loadBackup();
    await join(keys);
  });
  return true;
}

/** Forgets a sign-in that was not finished. */
export function giveUp() {
  joining = null;
  useSync.setState({ stage: 'off', problem: null });
}

/** Compares once more, which also renews the sign-in. Nothing else starts meanwhile. */
async function compareFirst(storage: Storage) {
  if ((await readAccount(storage))?.session) {
    await syncNow();
  }
  useSync.setState({ busy: true });
  return (await readAccount(storage))!;
}

/** Takes the account and everything else off this phone, if none of it is only here. */
export const logOut = () =>
  trying(async () => {
    const storage = openedStorage();
    const { session, watching } = await compareFirst(storage);
    const relatives = useFamily
      .getState()
      .vaults.map(({ file, key }) => ({ name: file, key }));
    // A nominee may have added something to the vault of a relative.
    const all = [storage, ...(await Promise.all(relatives.map(openBeside)))];
    const left = await Promise.all(all.map(howMuchIsLeft));
    if (!watching || left.some(({ toSend }) => toSend > 0)) {
      return 'unsent';
    }
    if (session) {
      // Without the server too: nothing on this phone can use the sign-in again.
      await endSessions(session.access, 'local').catch(() => {});
    }
    await removeVaults(relatives);
    files?.forget();
    files?.dropBackups();
    reminders?.set([]);
    await keepCards([]);
  });

/** For a phone that was lost or given away. */
export const logOutOthers = () =>
  trying(async () => {
    const storage = openedStorage();
    const { session, loggedOut } = await compareFirst(storage);
    if (!session) {
      return loggedOut ? 'loggedOut' : 'signedOut';
    }
    try {
      await endSessions(session.access, 'others');
    } catch (error) {
      await noteEnd(storage, error);
      await look(storage);
      throw error;
    }
    useSync.setState({ othersOut: true });
  });

/** Exchanges by itself while the vault is open, and never while it is closed. */
export function keepSyncing(): () => void {
  if (!hasServer) {
    return () => {};
  }
  let triedAt = 0;
  const tick = async () => {
    const { stage, signedIn, busy } = useSync.getState();
    if (stage !== 'on' || !signedIn || busy) {
      return;
    }
    const { toSend } = await howMuchIsLeft(openedStorage());
    if (toSend > 0 || Date.now() - triedAt > FETCH_MS) {
      triedAt = Date.now();
      await syncNow();
    }
  };
  const quietly = () => {
    tick().catch(() => {});
  };
  look(openedStorage()).then(quietly, () =>
    // The screens wait for this answer, and must not wait for ever.
    useSync.setState({ loaded: true }),
  );
  const timer = setInterval(quietly, LOOK_MS);
  const front = AppState.addEventListener('change', state => {
    if (state === 'active') {
      quietly();
    }
  });
  return () => {
    clearInterval(timer);
    front.remove();
    joining = null;
    useSync.setState(nothing, true);
  };
}

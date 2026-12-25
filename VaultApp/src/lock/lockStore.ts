import { AppState } from 'react-native';
import { create } from 'zustand';
import { openBackup, restoreInto, WrongWords } from '../storage/backup';
import { openStorage, type Storage } from '../storage/storage';
import {
  createKey,
  findStart,
  forgetKey,
  openKey,
  type Failure,
  type KeyResult,
  type Start,
  type VaultKey,
} from './vaultKey';
import { phoneLock } from './words';

/** Long enough to pick a file or send a message, short enough for a lost phone. */
export const AWAY_LIMIT_MS = 60_000;

export type LockStatus = 'checking' | Start | 'open';

interface LockState {
  status: LockStatus;
  /** Why the last try did not work, in plain words. */
  message: string | null;
  /** The app is out of sight: nothing in the vault may show. */
  away: boolean;
  /** The emergency screen is in front. It works while the vault is closed too. */
  emergency: boolean;
}

export const useLock = create<LockState>(() => ({
  status: 'checking',
  message: null,
  away: false,
  emergency: false,
}));

export const showEmergency = (emergency: boolean) =>
  useLock.setState({ emergency });

/** There only while the vault is open. The key itself is not kept. */
let storage: Storage | null = null;
/** Vaults of relatives that are open beside it, by file. */
const beside = new Map<string, Promise<Storage>>();
let busy = false;
let leftAt: number | null = null;

const messages: Record<Exclude<Failure, 'keyLost'>, string> = {
  cancelled: 'Not opened. Press the button to try again.',
  tooManyTries: `Too many tries. Wait a little, then use your phone's ${phoneLock.pin}.`,
  other: 'That did not work. Please try again.',
};
const unreadable =
  'Oritra could not read its storage. Nothing was changed. Please try again.';

export async function checkLock() {
  try {
    useLock.setState({ status: await findStart() });
  } catch {
    // Unreadable is treated as closed: opening it then says what is wrong.
    useLock.setState({ status: 'closed', message: messages.other });
  }
}

/** Runs one request at a time, or two presses would show two prompts. */
async function run(request: () => Promise<KeyResult | { problem: string }>) {
  if (busy) {
    return;
  }
  busy = true;
  useLock.setState({ message: null });
  try {
    const result = await request();
    if ('key' in result) {
      try {
        storage = await openStorage(result);
        useLock.setState({ status: 'open', emergency: false });
      } catch {
        // The key exists by now, so the next try opens instead of setting up.
        useLock.setState({ status: 'closed', message: unreadable });
      }
    } else if ('problem' in result) {
      useLock.setState({ message: result.problem });
    } else if (result.failure === 'keyLost') {
      useLock.setState({ status: 'keyLost' });
    } else {
      useLock.setState({ message: messages[result.failure] });
    }
  } catch {
    useLock.setState({ message: messages.other });
  } finally {
    busy = false;
  }
}

export const openVault = () => run(openKey);
export const setUpVault = () => run(createKey);

export const startAgain = () =>
  run(async () => {
    await forgetKey();
    return createKey();
  });

/**
 * Makes a new vault from the chosen backup. The words are tried first, so that
 * nothing has changed if they are wrong.
 */
export const restoreVault = (words: string) =>
  run(async () => {
    let backup: Storage;
    try {
      backup = await openBackup(words);
    } catch (error) {
      return {
        problem:
          error instanceof WrongWords
            ? 'These words do not open this file. Is it the right backup?'
            : 'This backup is damaged, or was made by a newer version of Oritra.',
      };
    }
    try {
      if (useLock.getState().status === 'keyLost') {
        await forgetKey();
      }
      const made = await createKey();
      if ('key' in made) {
        try {
          await restoreInto(backup, made);
        } catch {
          // An empty vault must not pass for the restored one.
          await forgetKey();
          return { problem: 'The backup could not be restored. Try again.' };
        }
      }
      return made;
    } finally {
      backup.close();
    }
  });

/** Opened once, for the screens and the exchange alike, until the vault closes. */
export function openBeside(vault: VaultKey): Promise<Storage> {
  const mine = openedStorage();
  let opening = beside.get(vault.name);
  if (!opening) {
    opening = openStorage(vault, true).then(opened => {
      if (storage !== mine) {
        opened.close();
        throw new Error('The vault is closed');
      }
      return opened;
    });
    beside.set(vault.name, opening);
    opening.catch(() => beside.delete(vault.name));
  }
  return opening;
}

/** Takes the vault of a relative off this phone. */
export async function dropBeside(vault: VaultKey) {
  const opened = await openBeside(vault);
  beside.delete(vault.name);
  opened.delete();
}

/**
 * Takes the vault, and those of relatives, off this phone for good. Whoever calls
 * this has made sure that nothing in them is only here.
 */
export async function removeVaults(relatives: VaultKey[]) {
  const mine = openedStorage();
  // First, and if it fails nothing has changed. Without it the rest is noise.
  await forgetKey();
  await Promise.all(relatives.map(vault => dropBeside(vault).catch(() => {})));
  beside.clear();
  storage = null;
  mine.delete();
  useLock.setState({
    status: 'new',
    message: 'You are logged out, and this phone is empty.',
  });
}

export function closeVault() {
  beside.forEach(opening =>
    opening.then(
      opened => opened.close(),
      () => {},
    ),
  );
  beside.clear();
  storage?.close();
  storage = null;
  useLock.setState({ status: 'closed', message: null });
}

export function openedStorage(): Storage {
  if (storage === null) {
    throw new Error('The vault is closed');
  }
  return storage;
}

function leave() {
  leftAt = Date.now();
  useLock.setState({ away: true });
}

function comeBack() {
  const gone = leftAt === null ? 0 : Date.now() - leftAt;
  leftAt = null;
  const { status } = useLock.getState();
  // A clock set back while away counts as too long.
  const closeNow = status === 'open' && (gone < 0 || gone > AWAY_LIMIT_MS);
  if (closeNow) {
    closeVault();
  }
  useLock.setState({ away: false });
  // Back from a call for help, nobody should be asked for a fingerprint.
  if (closeNow && !useLock.getState().emergency) {
    openVault();
  }
  // The person may have just set a phone lock in the settings.
  if (status === 'noPhoneLock') {
    checkLock();
  }
}

/** Closes the vault when the app has been left for a while. */
export function watchForLeaving(): () => void {
  const subscription = AppState.addEventListener('change', state => {
    if (state === 'active') {
      comeBack();
    } else if (state === 'background') {
      leave();
    }
  });
  return () => subscription.remove();
}

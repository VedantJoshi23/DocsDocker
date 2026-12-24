import { AppState } from 'react-native';
import { create } from 'zustand';
import {
  createKey,
  findStart,
  forgetLostKey,
  openKey,
  type Failure,
  type KeyResult,
  type Start,
} from './vaultKey';

/** Long enough to pick a file or send a message, short enough for a lost phone. */
export const AWAY_LIMIT_MS = 60_000;

export type LockStatus = 'checking' | Start | 'keyLost' | 'open';

interface LockState {
  status: LockStatus;
  /** Why the last try did not work, in plain words. */
  message: string | null;
  /** The app is out of sight: nothing in the vault may show. */
  away: boolean;
}

export const useLock = create<LockState>(() => ({
  status: 'checking',
  message: null,
  away: false,
}));

/** Held in memory only while the vault is open, and never in the store. */
let key: string | null = null;
let busy = false;
let leftAt: number | null = null;

const messages: Record<Exclude<Failure, 'keyLost'>, string> = {
  cancelled: 'Not opened. Press the button to try again.',
  tooManyTries: "Too many tries. Wait a little, then use your phone's PIN.",
  other: 'That did not work. Please try again.',
};

export async function checkLock() {
  try {
    useLock.setState({ status: await findStart() });
  } catch {
    // Unreadable is treated as closed: opening it then says what is wrong.
    useLock.setState({ status: 'closed', message: messages.other });
  }
}

/** Runs one request at a time, or two presses would show two prompts. */
async function run(request: () => Promise<KeyResult>) {
  if (busy) {
    return;
  }
  busy = true;
  useLock.setState({ message: null });
  try {
    const result = await request();
    if ('key' in result) {
      key = result.key;
      useLock.setState({ status: 'open' });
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
    await forgetLostKey();
    return createKey();
  });

export function closeVault() {
  key = null;
  useLock.setState({ status: 'closed', message: null });
}

export function vaultKey(): string {
  if (key === null) {
    throw new Error('The vault is closed');
  }
  return key;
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
  if (closeNow) {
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

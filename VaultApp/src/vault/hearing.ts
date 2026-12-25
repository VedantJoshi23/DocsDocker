import {
  ACCESSIBLE,
  STORAGE_TYPE,
  getGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import { create } from 'zustand';
import { useLock } from '../lock/lockStore';
import type { OwnWords } from '../number-access';
import { navigation } from './navigate';

/** What Vault listens for. Kept on this phone, and known while the vault is closed. */
export interface Hearing {
  /** A command counts only after the word "Vault". */
  nameFirst: boolean;
  own: OwnWords | null;
}

const SERVICE = 'hearing';
/** What recognisers write for "Vault". */
const NAMES = ['vault', 'volt', 'bolt'];

export const useHearing = create<Hearing>(() => ({
  nameFirst: false,
  own: null,
}));

export async function loadHearing() {
  try {
    const saved = await getGenericPassword({ service: SERVICE });
    if (saved) {
      useHearing.setState(JSON.parse(saved.password));
    }
  } catch {
    // Unreadable: plain "yes" and "no" still work.
  }
}

/** Fails if it could not be kept; then nothing changes. */
export async function keepHearing(change: Partial<Hearing>) {
  const next = { ...useHearing.getState(), ...change };
  await setGenericPassword('hearing', JSON.stringify(next), {
    service: SERVICE,
    storage: STORAGE_TYPE.AES_GCM_NO_AUTH,
    accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  useHearing.setState(next);
}

export const ownWords = () => useHearing.getState().own;

/** On the emergency page nobody should have to remember to say a name first. */
export function namesNeeded(): readonly string[] | null {
  const emergency =
    useLock.getState().status !== 'open' ||
    (navigation.isReady() &&
      navigation.getCurrentRoute()?.name === 'Emergency');
  return useHearing.getState().nameFirst && !emergency ? NAMES : null;
}

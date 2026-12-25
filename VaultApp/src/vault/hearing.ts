import {
  ACCESSIBLE,
  STORAGE_TYPE,
  getGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import { create } from 'zustand';
import { useLock } from '../lock/lockStore';
import type { OwnWords, SpokenName } from '../number-access';
import { navigation } from './navigate';

/** What Oritra listens for. Kept on this phone, and known while the vault is closed. */
export interface Hearing {
  /** A command counts only after the name. */
  nameFirst: boolean;
  own: OwnWords | null;
}

const SERVICE = 'hearing';
/**
 * No recogniser knows the word "Oritra", so it may come out as "or itra",
 * "Aritra" or "aura tra". The app was called Vault before, and still answers to it.
 */
export const NAME: SpokenName = {
  say: 'Oritra',
  written:
    /^(?:h?[aeiou]{1,2}h?r+[aeiou]{0,2}(?:mi)?t+[aeiou]?r[aeiou]{0,2}|orita|vault|volt|bolt)$/,
};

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
export function nameNeeded(): SpokenName | null {
  const emergency =
    useLock.getState().status !== 'open' ||
    (navigation.isReady() &&
      navigation.getCurrentRoute()?.name === 'Emergency');
  return useHearing.getState().nameFirst && !emergency ? NAME : null;
}

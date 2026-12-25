import { Platform } from 'react-native';
import {
  ACCESSIBLE,
  ACCESS_CONTROL,
  ERROR_CODE,
  STORAGE_TYPE,
  getGenericPassword,
  hasGenericPassword,
  isPasscodeAuthAvailable,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import files from '../native/NativeVaultFiles';
import { randomHex } from './random';

/**
 * The key that scrambles everything Oritra stores. The phone's secure storage
 * holds it and hands it over only after the phone's own lock (a fingerprint, a
 * face or a PIN), so the lock is more than a screen in the way.
 */
const SERVICE = 'vault-key';
const KEY_BYTES = 32;

export type Failure =
  /** The person backed out. */
  | 'cancelled'
  /** Too many wrong tries. */
  | 'tooManyTries'
  /** The phone destroyed the key, because the phone's own lock was removed. */
  | 'keyLost'
  | 'other';

/** `name` is the vault's file, so a new key can never meet an older vault. */
export type VaultKey = { name: string; key: string };
export type KeyResult = VaultKey | { failure: Failure };

export type Start = 'noPhoneLock' | 'new' | 'closed' | 'keyLost';

const prompt = (title: string) => ({ title, cancel: 'Cancel' });

function failureOf(error: unknown): Failure {
  switch ((error as { code?: string } | null)?.code) {
    case ERROR_CODE.AUTH_CANCELED:
    case ERROR_CODE.BIOMETRIC_TIMEOUT:
      return 'cancelled';
    case ERROR_CODE.BIOMETRIC_LOCKOUT:
    case ERROR_CODE.BIOMETRIC_LOCKOUT_PERMANENT:
      return 'tooManyTries';
    case ERROR_CODE.AUTH_INVALIDATED:
      return 'keyLost';
    default:
      return 'other';
  }
}

export async function findStart(): Promise<Start> {
  if (!(await isPasscodeAuthAvailable())) {
    return 'noPhoneLock';
  }
  if (await hasGenericPassword({ service: SERVICE })) {
    return opensNothing() ? 'new' : 'closed';
  }
  // An iPhone takes the key away without a word. Android says so when it is used.
  return Platform.OS === 'ios' && files?.hasVault() ? 'keyLost' : 'new';
}

/** An iPhone keeps the key when Oritra is deleted, but not the vault it opened. */
const opensNothing = () => Platform.OS === 'ios' && files?.hasVault() === false;

export async function openKey(): Promise<KeyResult> {
  try {
    const saved = await getGenericPassword({
      service: SERVICE,
      authenticationPrompt: prompt('Open your vault'),
    });
    return saved
      ? { name: saved.username, key: saved.password }
      : { failure: 'keyLost' };
  } catch (error) {
    return { failure: failureOf(error) };
  }
}

/** Refuses to replace a key that is already there: that would lose what it opens. */
export async function createKey(): Promise<KeyResult> {
  try {
    if (await hasGenericPassword({ service: SERVICE })) {
      if (!opensNothing()) {
        return { failure: 'other' };
      }
      await forgetKey();
    }
    const name = `vault-${randomHex(8)}`;
    const key = randomHex(KEY_BYTES);
    await setGenericPassword(name, key, {
      service: SERVICE,
      accessControl: ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      storage: STORAGE_TYPE.AES_GCM,
      accessible: ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
      authenticationPrompt: prompt('Set up your vault'),
    });
    return { name, key };
  } catch (error) {
    return { failure: failureOf(error) };
  }
}

/** What the key opened can never be read again. Lost, or the person logs out. */
export async function forgetKey(): Promise<void> {
  await resetGenericPassword({ service: SERVICE });
}

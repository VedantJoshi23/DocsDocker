import {
  ACCESS_CONTROL,
  ERROR_CODE,
  STORAGE_TYPE,
  getGenericPassword,
  hasGenericPassword,
  isPasscodeAuthAvailable,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';

/**
 * The key that scrambles everything Vault stores. Android's secure storage
 * holds it and hands it over only after the phone's fingerprint or PIN, so the
 * lock is more than a screen in the way.
 */
const SERVICE = 'vault-key';
const KEY_BYTES = 32;

/** Put in place by react-native-get-random-values, loaded first in index.js. */
declare const crypto: { getRandomValues(into: Uint8Array): Uint8Array };

export type Failure =
  /** The person backed out. */
  | 'cancelled'
  /** Too many wrong tries. */
  | 'tooManyTries'
  /** Android destroyed the key, because the phone's own lock was removed. */
  | 'keyLost'
  | 'other';

/** `name` is the vault's file, so a new key can never meet an older vault. */
export type VaultKey = { name: string; key: string };
export type KeyResult = VaultKey | { failure: Failure };

export type Start = 'noPhoneLock' | 'new' | 'closed';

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
  return (await hasGenericPassword({ service: SERVICE })) ? 'closed' : 'new';
}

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

function randomHex(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** Refuses to replace a key that is already there: that would lose what it opens. */
export async function createKey(): Promise<KeyResult> {
  try {
    if (await hasGenericPassword({ service: SERVICE })) {
      return { failure: 'other' };
    }
    const name = `vault-${randomHex(8)}`;
    const key = randomHex(KEY_BYTES);
    await setGenericPassword(name, key, {
      service: SERVICE,
      accessControl: ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      storage: STORAGE_TYPE.AES_GCM,
      authenticationPrompt: prompt('Set up your vault'),
    });
    return { name, key };
  } catch (error) {
    return { failure: failureOf(error) };
  }
}

/** Only after the person has been told that the old key is gone. */
export async function forgetLostKey(): Promise<void> {
  await resetGenericPassword({ service: SERVICE });
}

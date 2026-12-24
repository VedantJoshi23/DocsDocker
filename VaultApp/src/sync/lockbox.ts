import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { base64 } from '@scure/base';
import { mnemonicToEntropy } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { randomHex } from '../lock/random';

/**
 * Everything that leaves the phone goes through here. The ciphers are from
 * published libraries; this file only says what is locked with which key.
 */

const NONCE_BYTES = 12;
const KEY_BYTES = 32;

export const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], pair => parseInt(pair, 16));
export const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

/** Only plain letters, so that it needs no text encoder, which phones may lack. */
const toBytes = (text: string) =>
  Uint8Array.from(text, letter => letter.charCodeAt(0));

function plainJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[^ -~]/g,
    unit => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/** Two keys, because relatives will get the first one and never the second. */
export interface Keys {
  /** Opens documents, emergency details and places. */
  shared: string;
  /** Opens ID, bank and insurance details. */
  own: string;
}

export const newKeys = (): Keys => ({
  shared: randomHex(KEY_BYTES),
  own: randomHex(KEY_BYTES),
});

/** `label` is sealed in, so that a piece cannot be passed off as another. */
export function lock(value: unknown, key: string, label: string): string {
  const nonce = fromHex(randomHex(NONCE_BYTES));
  const locked = gcm(fromHex(key), nonce, toBytes(label)).encrypt(
    toBytes(plainJson(value)),
  );
  const all = new Uint8Array(nonce.length + locked.length);
  all.set(nonce);
  all.set(locked, nonce.length);
  return base64.encode(all);
}

/** Throws if the key or the label is another one, or if anything was changed. */
export function unlock<T>(text: string, key: string, label: string): T {
  const all = base64.decode(text);
  const bytes = gcm(
    fromHex(key),
    all.slice(0, NONCE_BYTES),
    toBytes(label),
  ).decrypt(all.slice(NONCE_BYTES));
  let json = '';
  for (let i = 0; i < bytes.length; i += 4096) {
    json += String.fromCharCode(...bytes.subarray(i, i + 4096));
  }
  return JSON.parse(json);
}

/** The key that the 12 words stand for, different for every account. */
export const keyOfWords = (words: string, account: string) =>
  toHex(
    hkdf(
      sha256,
      mnemonicToEntropy(words, wordlist),
      toBytes(account),
      toBytes('vault account 1'),
      KEY_BYTES,
    ),
  );

/** What a person signs and is known by. Their phones all make it from the words. */
export interface Identity {
  sign: string;
  box: string;
  /** Goes out in their code: who has it was shown the code. */
  invite: string;
}

export const identityOf = (words: string, account: string): Identity => {
  const part = (what: string, bytes = KEY_BYTES) =>
    toHex(
      hkdf(
        sha256,
        mnemonicToEntropy(words, wordlist),
        toBytes(account),
        toBytes(`vault ${what} 1`),
        bytes,
      ),
    );
  return { sign: part('sign'), box: part('box'), invite: part('invite', 16) };
};

/** For a letter between two people: both must be right, the box and the invite. */
export const keyOfLetter = (agreed: string, invite: string) =>
  toHex(
    hkdf(
      sha256,
      fromHex(agreed),
      fromHex(invite),
      toBytes('vault letter 1'),
      KEY_BYTES,
    ),
  );

export const digest = (text: string) => toHex(sha256(toBytes(text)));

/** Every file has a key of its own, so that one can be given away alone. */
export const keyOfFile = (keys: Keys, fileId: string) =>
  toHex(
    hkdf(
      sha256,
      fromHex(keys.shared),
      toBytes(fileId),
      toBytes('vault file 1'),
      KEY_BYTES,
    ),
  );

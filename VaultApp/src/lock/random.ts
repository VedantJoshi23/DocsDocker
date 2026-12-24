/** Put in place by react-native-get-random-values, loaded first in index.js. */
declare const crypto: { getRandomValues(into: Uint8Array): Uint8Array };

/** Unguessable, from the phone's own secure source. */
export function randomHex(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

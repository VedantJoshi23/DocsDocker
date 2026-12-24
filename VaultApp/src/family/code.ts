import { base64 } from '@scure/base';
import native from '../native/NativeVaultSync';
import { fromHex, toHex, type Identity } from '../sync/lockbox';

/**
 * What a relative shows as a QR code. It lets others send them something, and
 * opens nothing: a photo of it does no harm.
 */
export interface Code {
  account: string;
  sign: string;
  box: string;
  invite: string;
  name: string;
}

const START = 'VAULT1:';
const NAME_LIMIT = 40;
const parts = { account: 16, sign: 32, box: 32, invite: 16 };

export function codeOf(me: Identity, account: string, name: string): string {
  const hex = [
    account.replace(/-/g, ''),
    native!.signKey(me.sign),
    native!.boxKey(me.box),
    me.invite,
  ].join('');
  // Names in any script, without a text encoder, which phones may lack.
  const written = encodeURIComponent([...name].slice(0, NAME_LIMIT).join(''))
    .match(/%..|./g)!
    .map(c =>
      c.length > 1 ? c.slice(1) : toHex(Uint8Array.of(c.charCodeAt(0))),
    )
    .join('');
  return START + base64.encode(fromHex(hex + written));
}

/** Null for any other code. */
export function readCode(text: string): Code | null {
  if (!text.startsWith(START)) {
    return null;
  }
  try {
    let rest = toHex(base64.decode(text.slice(START.length)));
    const found: Record<string, string> = {};
    for (const [part, bytes] of Object.entries(parts)) {
      found[part] = rest.slice(0, bytes * 2);
      rest = rest.slice(bytes * 2);
    }
    const name = decodeURIComponent(rest.replace(/../g, '%$&')).trim();
    if (!name) {
      return null;
    }
    return {
      ...(found as Omit<Code, 'name'>),
      account: found.account.replace(
        /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
        '$1-$2-$3-$4-$5',
      ),
      name,
    };
  } catch {
    return null;
  }
}

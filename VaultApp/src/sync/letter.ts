import native from '../native/NativeVaultSync';
import { keyOfLetter, lock, unlock, type Identity, type Keys } from './lockbox';
import type { Share } from './server';

/**
 * The keys to a vault, on their way to one relative. Only that relative can open
 * the letter, and only somebody who was shown their code can have written it, so
 * the server cannot slip in one of its own.
 */
interface Letter {
  v: 1;
  name: string;
  /** What the owner's signatures fit. */
  sign: string;
  keys: Keys;
}

type Place = Pick<Share, 'owner' | 'relative' | 'id' | 'nominee'>;

const label = ({ owner, relative, id, nominee }: Place) =>
  `letter ${owner} ${relative} ${id} ${nominee ? 'nominee' : 'relative'}`;

export function writeLetter(
  me: Identity,
  to: { box: string; invite: string },
  place: Place,
  name: string,
  keys: Keys,
): string {
  const letter: Letter = {
    v: 1,
    name,
    sign: native!.signKey(me.sign),
    // The second key is for the nominee alone.
    keys: { shared: keys.shared, own: place.nominee ? keys.own : '' },
  };
  const key = keyOfLetter(native!.agree(me.box, to.box), to.invite);
  return `${native!.boxKey(me.box)}.${lock(letter, key, label(place))}`;
}

/** Throws if it is not for me, or not from somebody who has seen my code. */
export function openLetter(me: Identity, share: Share): Letter {
  const [box, text] = share.letter.split('.');
  const letter = unlock<Letter>(
    text,
    keyOfLetter(native!.agree(me.box, box), me.invite),
    label(share),
  );
  if (letter.v !== 1 || (share.nominee && !letter.keys.own)) {
    throw new Error('Not a letter');
  }
  return letter;
}

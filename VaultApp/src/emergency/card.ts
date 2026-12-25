import {
  ACCESSIBLE,
  STORAGE_TYPE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import { create } from 'zustand';
import type { Day } from '../vault/dates';

/**
 * What a helper may see without opening the vault. It is a copy, kept outside
 * the vault and scrambled with a key that needs no fingerprint. So only what an
 * emergency calls for goes in: never a document or a full ID number.
 */
export interface Card {
  /** The person's id in the vault. */
  id: string;
  /** Whose phone this is. Only one card can say so. */
  owner: boolean;
  name: string;
  born: Day | null;
  blood: string | null;
  allergies: string | null;
  illnesses: string | null;
  medicines: string | null;
  /** The last four digits. */
  abha: string | null;
  home: string | null;
  /** How to find the home, such as the floor and the gate. */
  wayThere: string | null;
  contacts: CardContact[];
}

export interface CardContact {
  id: string;
  name: string;
  relation: string | null;
  phone: string;
}

const SERVICE = 'emergency-card';

/** null until they have been read. */
export const useCards = create<{ cards: Card[] | null }>(() => ({
  cards: null,
}));

/** What the copy on the phone holds, as far as is known. */
let written: string | null = null;

export async function loadCards() {
  let cards: Card[] = [];
  try {
    const saved = await getGenericPassword({ service: SERVICE });
    if (saved) {
      cards = JSON.parse(saved.password);
      written ??= saved.password;
    }
  } catch {
    // Unreadable: the emergency numbers must still work.
  }
  // The open vault knows better, and may have been quicker.
  if (useCards.getState().cards === null) {
    useCards.setState({ cards });
  }
}

let writing: Promise<unknown> = Promise.resolve();

/** Fails if the copy could not be written; the screen shows the new one anyway. */
export function keepCards(cards: Card[]): Promise<void> {
  useCards.setState({ cards });
  const text = JSON.stringify(cards);
  // One after another, so that the newest is written last.
  const done = writing.then(async () => {
    if (text === written) {
      return;
    }
    written = null;
    if (cards.length === 0) {
      await resetGenericPassword({ service: SERVICE });
    } else {
      await setGenericPassword('card', text, {
        service: SERVICE,
        storage: STORAGE_TYPE.AES_GCM_NO_AUTH,
        accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }
    written = text;
  });
  writing = done.catch(() => {});
  return done;
}

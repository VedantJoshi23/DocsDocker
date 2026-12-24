import { create } from 'zustand';
import { openedStorage } from '../lock/lockStore';
import type { Storage } from '../storage/storage';

/** The vault of a relative, on this phone. */
export interface FamilyVault {
  account: string;
  /** The permission it came with. Another one means other rights. */
  share: string;
  name: string;
  nominee: boolean;
  file: string;
  key: string;
}

/** Whose vault is on the screen: that of a relative, or null for the own one. */
export const useShown = create<{ vault: FamilyVault | null }>(() => ({
  vault: null,
}));

let theirs: Storage | null = null;
let helping: string | null = null;

/** What the document and information screens read from and write to. */
export const shownStorage = (): Storage => theirs ?? openedStorage();

/** The account of the person holding the phone while they add to another vault. */
export const helperHere = () => helping;

export function setShown(
  vault: FamilyVault | null,
  storage: Storage | null,
  me: string | null = null,
) {
  theirs = storage;
  helping = me;
  useShown.setState({ vault });
}

export const firstName = (name: string) => name.split(' ')[0];

/** In the own vault everything; in others a nominee may change, the rest look. */
export const mayChange = (vault: FamilyVault | null) =>
  vault === null || vault.nominee;

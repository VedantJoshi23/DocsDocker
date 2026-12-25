import {
  TurboModuleRegistry,
  type CodegenTypes,
  type TurboModule,
} from 'react-native';

export type Arrived = {
  name: string | null;
  /** The app it was shared from or the place it was picked from, if known. */
  from: string | null;
};

export type Page = {
  /** "pdf" or "picture". */
  type: string;
  count: number;
  width: number;
  height: number;
  /** The page itself, as a data: address. It is never written to a file. */
  uri: string;
};

export type FoundDetails = {
  /** A name from the Kind list in DetailReader.kt and DetailReader.swift. */
  kind: string | null;
  number: string | null;
  /** YYYY-MM-DD. Only a suggestion: the person has to confirm it. */
  expiry: string | null;
  neverExpires: boolean;
};

/**
 * Promises are rejected with a code: too_big, locked, unreadable,
 * nothing_to_pick_with or closed.
 */
export interface Spec extends TurboModule {
  /** Opens the phone's own picker: "photo" or "file". */
  pick(what: string): Promise<void>;
  /** Loads the file that is waiting, if there is one. */
  fetch(): Promise<Arrived | null>;
  /** The contents loaded by fetch(). */
  fetched(): ArrayBuffer;
  /** The waiting file was saved or turned down. */
  forget(): void;
  page(
    file: ArrayBuffer,
    password: string,
    index: number,
    width: number,
  ): Promise<Page>;
  details(file: ArrayBuffer, password: string): Promise<FoundDetails>;
  /** Opens the phone's share menu. */
  share(file: ArrayBuffer, name: string): Promise<void>;
  /** The same for a QR code. `rows` has a 1 for every dark square, and `words` go below it. */
  shareCode(rows: string[], words: string, name: string): Promise<void>;
  /**
   * Lets the person choose a picture, and answers what the QR codes in it say.
   * Null if they backed out.
   */
  pickCode(): Promise<string[] | null>;

  /** Copies backup.tmp to a place the person chooses, and reads it back to compare. */
  saveBackup(name: string): Promise<boolean>;
  /** Lets the person choose a backup, and copies it to restore.tmp. */
  chooseBackup(): Promise<boolean>;
  /** Removes both working copies. */
  dropBackups(): void;
  /** Whether the file of a vault is on this phone. */
  hasVault(): boolean;

  /** A file was shared or picked, and is waiting. */
  readonly onArrived: CodegenTypes.EventEmitter<void>;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultFiles');

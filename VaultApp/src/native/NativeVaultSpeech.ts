import {
  TurboModuleRegistry,
  type CodegenTypes,
  type TurboModule,
} from 'react-native';

export type HeardEvent = {
  /** Echoes the id given to startListening, so late events can be dropped. */
  session: number;
  /** The recogniser's best guess. */
  text: string;
  /** Its other guesses, best first. */
  others: Array<string>;
  isFinal: boolean;
};

export type EndedEvent = {
  session: number;
  /** "silence" when nothing was said; otherwise recognition failed. */
  reason: string;
};

export type Voices = {
  /** Those that work without the internet, always in the same order. */
  names: Array<string>;
  /** The one in use; empty if the phone has none of them. */
  chosen: string;
  /** 1 is the usual speed. */
  rate: number;
};

export interface Spec extends TurboModule {
  /** iOS only; Android asks through PermissionsAndroid. */
  requestPermission(): Promise<boolean>;
  /** Rejects if recognition cannot start. `phrases` bias the recogniser. */
  startListening(
    session: number,
    locale: string,
    phrases: Array<string>,
  ): Promise<void>;
  stopListening(): void;
  /** Resolves once the text has been spoken, stopped, or could not be spoken. */
  speak(text: string, locale: string): Promise<void>;
  stopSpeaking(): void;
  /** Looks again each time: one may just have been downloaded. */
  voices(locale: string): Promise<Voices>;
  /** Kept on this phone only. */
  chooseVoice(name: string, rate: number): void;
  /** Opens the page where the phone downloads voices. Rejects if there is none. */
  downloadVoices(): Promise<void>;

  readonly onHeard: CodegenTypes.EventEmitter<HeardEvent>;
  readonly onEnded: CodegenTypes.EventEmitter<EndedEvent>;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultSpeech');

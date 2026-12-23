/** Why listening stopped without the user asking. */
export type VoiceProblem = 'denied' | 'unavailable';

export interface SpeechListener {
  /** `text` is the best guess; `others` are the rest, best first. */
  onHeard(text: string, isFinal: boolean, others?: string[]): void;
  /** The recogniser stopped by itself; "silence" means it can be restarted. */
  onEnded(reason: 'silence' | 'error'): void;
}

export interface SpeechEngine {
  requestPermission(): Promise<boolean>;
  /** Rejects if recognition cannot start. */
  start(phrases: string[], listener: SpeechListener): Promise<void>;
  /** After this no more events reach the listener. */
  stop(): void;
  /** Resolves once the text has been spoken or stopped; null if it cannot. */
  speak(text: string): Promise<void> | null;
  stopSpeaking(): void;
}

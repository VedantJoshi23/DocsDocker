export type Kicker =
  | 'OPENING'
  | 'CALLING'
  | 'CONFIRM SHARE'
  | 'SENDING'
  | 'GOING BACK'
  | 'ROUTE TO'
  | 'REVEALING'
  | 'HIDING'
  | 'SAVING'
  | 'STARTING'
  | 'SHOWING'
  | 'CHOOSING'
  | 'PLAYING'
  | 'LINKING'
  | 'UNLINKING';

/**
 * These reach other people, so silence is never consent: they need a spoken
 * "yes" or a tap on YES, wherever in the app they are.
 */
const NEEDS_YES: ReadonlySet<Kicker> = new Set<Kicker>(['CALLING', 'SENDING']);

export const needsYes = ({ kicker }: { kicker: Kicker }) =>
  NEEDS_YES.has(kicker);

/** An actionable item on the current screen, listed in reading order. */
export interface Target {
  /** Stable key used by the view to look up its badge. Never a number. */
  id: string;
  label: string;
  kicker: Kicker;
  run: () => void;
}

export interface NumberedTarget extends Target {
  n: number;
}

/**
 * Something that can be said but has no number, such as a filter or tab name. The
 * whole phrase must match, and it wins over a partial label match.
 */
export interface Command {
  phrase: string;
  label: string;
  kicker: Kicker;
  /** Already in effect: still accepted, but not suggested. */
  active?: boolean;
  run: () => void;
}

export type Resolution =
  | { type: 'target'; heard: string; target: NumberedTarget }
  | { type: 'command'; heard: string; command: Command }
  | { type: 'back'; heard: string }
  | { type: 'emergency'; heard: string }
  | { type: 'none'; heard: string };

export interface Pending {
  /** Distinguishes consecutive confirmations so the progress bar restarts. */
  key: number;
  num: string;
  label: string;
  kicker: Kicker;
  run: () => void;
}

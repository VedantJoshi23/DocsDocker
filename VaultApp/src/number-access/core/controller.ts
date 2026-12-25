import { createStore } from 'zustand/vanilla';
import {
  afterName,
  beginsOwn,
  saysEmergency,
  type OwnWords,
} from './listening';
import { numberTargets } from './numbering';
import { resolve } from './resolve';
import type { VoiceProblem } from './speech';
import { answerTo, resolveSpoken, saysCancel } from './spoken';
import {
  needsYes,
  type Command,
  type NumberedTarget,
  type Pending,
  type Resolution,
  type Target,
} from './types';

export const READBACK_MIN_MS = 600;
export const READBACK_MAX_MS = 4000;
/** If the voice never reports finishing, the command goes ahead after this. */
export const SPOKEN_LIMIT_MS = 8000;
/** With no answer in this time, a call or message is dropped. */
export const ANSWER_LIMIT_MS = 15000;
/** After the read-back the microphone listens this long for "cancel". */
export const CANCEL_WINDOW_MS = 3000;
/** Words being heard hold the command until they have stopped for this long... */
export const CANCEL_HOLD_MS = 1000;
/** ...but talk nearby can hold it back by no more than this. */
export const CANCEL_HOLD_LIMIT_MS = 3000;
/** After the name alone, what follows within this time is meant for the app. */
export const ATTENTION_MS = 8000;

export interface NumberAccessState {
  targets: NumberedTarget[];
  commands: readonly Command[];
  listening: boolean;
  keypad: boolean;
  /** Text for the listening panel, already formatted; null = nothing yet. */
  heard: string | null;
  pending: Pending | null;
  /** The pending call or message has been read back and needs a "yes". */
  awaitingYes: boolean;
  /** The pending command has been read back and goes ahead unless cancelled. */
  awaitingCancel: boolean;
  /** How long the confirmation bar takes to drain. */
  windowMs: number;
  /** Set while the panel is open but the microphone could not be used. */
  voiceProblem: VoiceProblem | null;
  /** The app is in the background. */
  paused: boolean;
  /** Counts screen changes, so that a half-heard phrase is not carried over. */
  screenChanges: number;
}

export interface NumberAccessOptions {
  onBack: () => void;
  /** Left out while there is no emergency screen: the word is then unknown. */
  onEmergency?: () => void;
  /** Commands accepted on every screen, such as tab names. */
  globalCommands?: readonly Command[];
  getReadbackMs: () => number;
  /** The person's own answers, if they chose any. */
  getOwnWords?: () => OwnWords | null;
  /**
   * The ways a recogniser writes the name that has to come before a command, or
   * null if everything heard counts. Answers never need it.
   */
  getNames?: () => readonly string[] | null;
}

const closed = {
  listening: false,
  keypad: false,
  heard: null,
  pending: null,
  awaitingYes: false,
  awaitingCancel: false,
  voiceProblem: null,
} as const;

export function clampReadback(ms: number): number {
  return Math.min(READBACK_MAX_MS, Math.max(READBACK_MIN_MS, ms));
}

/** Framework-free: owns targets, listening state and the confirmation timer. */
export function createNumberAccess(options: NumberAccessOptions) {
  const store = createStore<NumberAccessState>(() => ({
    targets: [],
    commands: [],
    windowMs: 0,
    paused: false,
    screenChanges: 0,
    ...closed,
  }));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let speechTimer: ReturnType<typeof setTimeout> | undefined;
  /** The command runs once the bar has drained and the voice has finished. */
  let draining = false;
  let speaking = false;
  /** When the bar will have drained. */
  let drainedAt = 0;
  /** Words heard cannot hold the command back beyond this time. */
  let holdLimit = 0;
  let nextKey = 1;
  /** The name was said by itself: until then the next words need no name. */
  let attentiveUntil = 0;

  const ownWords = () => options.getOwnWords?.() ?? null;
  const names = () => options.getNames?.() ?? null;

  function question() {
    const own = ownWords();
    return own ? `Say “${own.yes}” or “${own.no}”` : 'Say yes or no';
  }

  function canHear() {
    const { listening, voiceProblem } = store.getState();
    return listening && voiceProblem === null;
  }

  function stopTimers() {
    clearTimeout(timer);
    clearTimeout(speechTimer);
  }

  /** Closes the panel and aborts any pending command. */
  function close() {
    stopTimers();
    store.setState(closed);
  }

  /** Voice stays on until it is closed. Without a microphone, just close. */
  function settle() {
    if (store.getState().voiceProblem) {
      close();
    } else {
      drop(null);
      store.setState({ keypad: false });
    }
  }

  /** Aborts the pending command but keeps listening. */
  function drop(heard: string | null) {
    stopTimers();
    store.setState({
      pending: null,
      awaitingYes: false,
      awaitingCancel: false,
      heard,
    });
  }

  function runPending() {
    const { pending } = store.getState();
    if (pending) {
      settle();
      pending.run();
    }
  }

  function readbackOver() {
    const { pending } = store.getState();
    if (!pending || draining || speaking) {
      return;
    }
    if (needsYes(pending)) {
      stopTimers();
      timer = setTimeout(
        () => drop('No answer — nothing was done'),
        ANSWER_LIMIT_MS,
      );
      store.setState(({ heard }) => ({
        awaitingYes: true,
        heard: canHear() ? question() : heard,
      }));
    } else {
      runPending();
    }
  }

  /** The read-back is over: leave time to say "cancel", then go ahead. */
  function openCancelWindow() {
    stopTimers();
    const now = Date.now();
    const runAt = Math.max(now + CANCEL_WINDOW_MS, drainedAt);
    holdLimit = runAt + CANCEL_HOLD_LIMIT_MS;
    timer = setTimeout(runPending, runAt - now);
    store.setState({
      awaitingCancel: true,
      heard: `Say “${ownWords()?.no ?? 'cancel'}” to stop`,
    });
  }

  /** Cancels at once, even on a half-finished phrase. Other talk only waits. */
  function heardInCancelWindow(guesses: string[]) {
    const own = ownWords();
    if (guesses.some(guess => saysCancel(guess, own))) {
      drop('Cancelled');
      return;
    }
    if (own && !own.usualToo && !guesses.some(g => beginsOwn(g, own.no))) {
      return; // Nothing that could still become the person's words.
    }
    const now = Date.now();
    const runAt = Math.max(
      now + CANCEL_HOLD_MS,
      holdLimit - CANCEL_HOLD_LIMIT_MS,
    );
    clearTimeout(timer);
    timer = setTimeout(runPending, Math.min(runAt, holdLimit) - now);
  }

  function allCommands(): Command[] {
    return [...store.getState().commands, ...(options.globalCommands ?? [])];
  }

  function confirm(command: Omit<Pending, 'key'>, heard: string) {
    stopTimers();
    draining = true;
    speaking = false;
    // Subscribers may call readingAloud here, which lengthens the window.
    store.setState({
      pending: { ...command, key: nextKey++ },
      awaitingYes: false,
      awaitingCancel: false,
      windowMs: clampReadback(options.getReadbackMs()),
      heard: `“${heard}”`,
      keypad: false,
    });
    const { windowMs } = store.getState();
    drainedAt = Date.now() + windowMs;
    timer = setTimeout(() => {
      draining = false;
      readbackOver();
    }, windowMs);
  }

  function act(result: Resolution) {
    switch (result.type) {
      case 'target': {
        const { n, label, kicker, run } = result.target;
        confirm({ num: String(n), label, kicker, run }, result.heard);
        break;
      }
      case 'command': {
        const { label, kicker, run } = result.command;
        confirm({ num: '·', label, kicker, run }, result.heard);
        break;
      }
      case 'back':
        confirm(
          {
            num: '0',
            label: 'Go back',
            kicker: 'GOING BACK',
            run: options.onBack,
          },
          result.heard,
        );
        break;
      case 'emergency':
        if (!options.onEmergency) {
          drop(`“${result.heard}” — not on this screen`);
          break;
        }
        confirm(
          {
            num: '·',
            label: 'Emergency profile',
            kicker: 'OPENING',
            run: options.onEmergency,
          },
          result.heard,
        );
        break;
      case 'panel':
        // Only shows or hides keys, so there is nothing to read back.
        if (result.show === 'closed') {
          close();
        } else {
          store.setState(({ awaitingYes }) => ({
            keypad: result.show === 'keypad',
            heard: awaitingYes ? question() : null,
          }));
        }
        break;
      case 'none':
        // An unrecognised follow-up must not let an earlier command fire.
        drop(`“${result.heard}” — not on this screen`);
    }
  }

  /**
   * Leaves out what was not said to the app, where a name has to come first.
   * Null if nothing is left.
   */
  function addressed(guesses: string[]): string[] | null {
    const known = names();
    if (!known || saysEmergency(guesses[0])) {
      return guesses;
    }
    const rests = guesses.map(guess => afterName(guess, known));
    if (rests.some(rest => rest !== null)) {
      return rests.flatMap(rest => rest ?? []);
    }
    return Date.now() < attentiveUntil ? guesses : null;
  }

  return {
    store,
    close,
    allCommands,
    ownWords,
    names,
    globalCommands: options.globalCommands ?? [],

    /** Drops anything pending from the old screen, but keeps listening. */
    screenChanged() {
      settle();
      store.setState(s => ({ screenChanges: s.screenChanges + 1 }));
    },

    /** Nothing is heard or carried out while the app is in the background. */
    setPaused(paused: boolean) {
      if (paused) {
        drop(null);
        store.setState({ paused });
      } else if (store.getState().voiceProblem === 'unavailable') {
        // Another app may have had the microphone: try again.
        store.setState({ paused, voiceProblem: null, keypad: false });
      } else {
        store.setState({ paused });
      }
    },

    /**
     * Replaces the current screen's targets and renumbers them. If the items
     * changed, a pending command is dropped: its number may mean something else.
     */
    setTargets(targets: readonly Target[], commands: readonly Command[] = []) {
      const previous = store.getState().targets;
      const sameItems =
        previous.length === targets.length &&
        previous.every((t, i) => t.id === targets[i].id);
      if (!sameItems) {
        drop(null);
      }
      store.setState({ targets: numberTargets(targets), commands });
    },

    toggleListening() {
      const { listening } = store.getState();
      close();
      store.setState({ listening: !listening });
    },

    toggleKeypad() {
      store.setState(s => ({ keypad: !s.keypad }));
    },

    /** Asks about a command that was tapped, as if it had been said. */
    ask({ label, kicker, run }: Omit<Target, 'id'>) {
      close();
      store.setState({ listening: true });
      confirm({ num: '·', label, kicker, run }, label);
    },

    cancel() {
      drop(null);
    },

    /** YES was tapped: goes ahead at once, even during the read-back. */
    sayYes: runPending,

    /** The pending command is being spoken: hold it until that has finished. */
    readingAloud(finished: Promise<void>, estimatedMs: number) {
      const { pending, windowMs } = store.getState();
      const cancellable = pending !== null && !needsYes(pending) && canHear();
      speaking = true;
      const done = () => {
        // Speech cut short by a cancel must not affect a later command.
        if (pending && store.getState().pending === pending) {
          speaking = false;
          if (cancellable && canHear()) {
            openCancelWindow();
          } else {
            readbackOver();
          }
        }
      };
      finished.then(done, done);
      speechTimer = setTimeout(done, SPOKEN_LIMIT_MS);
      store.setState({
        windowMs:
          Math.min(SPOKEN_LIMIT_MS, Math.max(windowMs, estimatedMs)) +
          (cancellable ? CANCEL_WINDOW_MS : 0),
      });
    },

    /** Entry point for the keypad and phrase chips. */
    submit(input: string | number) {
      act(resolve(input, store.getState().targets, allCommands()));
    },

    /**
     * Entry point for recognised speech. The recogniser's other guesses count
     * only if its best one means nothing here, and never as a plain "yes".
     */
    submitSpoken(text: string, others: string[] = []) {
      const { targets, awaitingYes, awaitingCancel } = store.getState();
      if (awaitingCancel) {
        heardInCancelWindow([text, ...others]);
        return;
      }
      const own = ownWords();
      // The person's own words are rare, so any guess that has them will do.
      const answers = own
        ? [text, ...others].map(guess => answerTo(guess, own))
        : [answerTo(text)];
      if (awaitingYes && answers.includes('no')) {
        drop('Cancelled');
        return;
      }
      if (awaitingYes && answers.includes('yes')) {
        runPending();
        return;
      }
      if (awaitingYes && answerTo(text) !== null) {
        return; // A plain "yes" or "no", which the person switched off.
      }
      const meant = addressed([text, ...others]);
      if (!meant) {
        return; // Not said to the app.
      }
      if (meant.length === 0) {
        // Only the name.
        attentiveUntil = Date.now() + ATTENTION_MS;
        store.setState({
          heard: awaitingYes ? question() : 'Yes? Say a number or a name',
        });
        return;
      }
      attentiveUntil = 0;
      const [best, ...rest] = meant;
      const result = resolveSpoken(
        best,
        targets,
        allCommands(),
        awaitingYes ? [] : rest,
      );
      if (awaitingYes && result.type === 'none') {
        // Other talk is not an answer: keep waiting.
        store.setState({
          heard: own ? question() : `“${result.heard}” — say yes or no`,
        });
      } else {
        act(result);
      }
    },

    /** Shows words as they are recognised, before the phrase is finished. */
    hearing(text: string, others: string[] = []) {
      const { awaitingCancel, awaitingYes } = store.getState();
      if (awaitingCancel) {
        heardInCancelWindow([text, ...others]);
        return;
      }
      if (awaitingYes && ownWords()) {
        return; // The words to say stay on the screen.
      }
      const [meant] = addressed([text]) ?? [];
      if (meant) {
        store.setState({ heard: `“${meant}”` });
      }
    },

    /** Voice cannot be used: the keypad is the guaranteed path. */
    voiceFailed(problem: VoiceProblem) {
      store.setState({ voiceProblem: problem, keypad: true, heard: null });
    },
  };
}

export type NumberAccess = ReturnType<typeof createNumberAccess>;

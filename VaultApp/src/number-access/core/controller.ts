import { createStore } from 'zustand/vanilla';
import { numberTargets } from './numbering';
import { resolve } from './resolve';
import type { VoiceProblem } from './speech';
import { answerTo, resolveSpoken } from './spoken';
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
  onEmergency: () => void;
  /** Commands accepted on every screen, such as tab names. */
  globalCommands?: readonly Command[];
  getReadbackMs: () => number;
}

const closed = {
  listening: false,
  keypad: false,
  heard: null,
  pending: null,
  awaitingYes: false,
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
  let nextKey = 1;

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
    store.setState({ pending: null, awaitingYes: false, heard });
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
      const { listening, voiceProblem, heard } = store.getState();
      const canAnswer = listening && !voiceProblem;
      store.setState({
        awaitingYes: true,
        heard: canAnswer ? 'Say yes or no' : heard,
      });
    } else {
      runPending();
    }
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
      windowMs: clampReadback(options.getReadbackMs()),
      heard: `“${heard}”`,
      keypad: false,
    });
    timer = setTimeout(() => {
      draining = false;
      readbackOver();
    }, store.getState().windowMs);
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
      case 'none':
        // An unrecognised follow-up must not let an earlier command fire.
        drop(`“${result.heard}” — not on this screen`);
    }
  }

  return {
    store,
    close,
    allCommands,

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

    cancel() {
      drop(null);
    },

    /** YES was tapped: goes ahead at once, even during the read-back. */
    sayYes: runPending,

    /** The pending command is being spoken: hold it until that has finished. */
    readingAloud(finished: Promise<void>, estimatedMs: number) {
      const { pending, windowMs } = store.getState();
      speaking = true;
      const done = () => {
        // Speech cut short by a cancel must not affect a later command.
        if (pending && store.getState().pending === pending) {
          speaking = false;
          readbackOver();
        }
      };
      finished.then(done, done);
      speechTimer = setTimeout(done, SPOKEN_LIMIT_MS);
      store.setState({
        windowMs: Math.min(SPOKEN_LIMIT_MS, Math.max(windowMs, estimatedMs)),
      });
    },

    /** Entry point for the keypad and phrase chips. */
    submit(input: string | number) {
      act(resolve(input, store.getState().targets, allCommands()));
    },

    /**
     * Entry point for recognised speech. The recogniser's other guesses count
     * only if its best one means nothing here, and never as an answer.
     */
    submitSpoken(text: string, others: string[] = []) {
      const { targets, awaitingYes } = store.getState();
      const answer = awaitingYes ? answerTo(text) : null;
      if (answer === 'yes') {
        runPending();
      } else if (answer === 'no') {
        drop(null);
      } else {
        const result = resolveSpoken(
          text,
          targets,
          allCommands(),
          awaitingYes ? [] : others,
        );
        if (awaitingYes && result.type === 'none') {
          // Other talk is not an answer: keep waiting.
          store.setState({ heard: `“${result.heard}” — say yes or no` });
        } else {
          act(result);
        }
      }
    },

    /** Shows words as they are recognised, before the phrase is finished. */
    hearing(text: string) {
      store.setState({ heard: `“${text}”` });
    },

    /** Voice cannot be used: the keypad is the guaranteed path. */
    voiceFailed(problem: VoiceProblem) {
      store.setState({ voiceProblem: problem, keypad: true, heard: null });
    },
  };
}

export type NumberAccess = ReturnType<typeof createNumberAccess>;

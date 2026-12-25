import type { NumberAccess } from './controller';
import { NUMBER_WORDS } from './resolve';
import type { SpeechEngine, VoiceProblem } from './speech';
import { readbackText, spokenMs } from './spoken';

/** A pause this long after the last word counts as the end of a phrase. */
export const PHRASE_PAUSE_MS = 800;
/** Lets the last command's screen change and sound settle first. */
export const RESUME_MS = 300;
/**
 * Recognisers end by themselves after a few seconds of silence, and listening
 * simply restarts. Errors, or ending at once, several times running mean that
 * voice is not working.
 */
const QUICK_END_MS = 1000;
const MAX_FAILURES = 3;
const RETRY_MS = 300;

/**
 * Drives the microphone and the spoken read-back from the controller's state:
 * listen while the panel is open, on every screen, stop while a command is
 * being read back so the app never hears itself, and fall back to the keypad
 * if voice fails.
 */
export function connectVoice(access: NumberAccess, engine: SpeechEngine) {
  let active = false;
  let askingPermission = false;
  /** Invalidates async work begun before the latest start or stop. */
  let run = 0;
  let failures = 0;
  let phraseTimer: ReturnType<typeof setTimeout> | undefined;
  let startTimer: ReturnType<typeof setTimeout> | undefined;

  function stop() {
    active = false;
    run++;
    clearTimeout(phraseTimer);
    clearTimeout(startTimer);
    engine.stop();
  }

  function giveUp(problem: VoiceProblem) {
    stop();
    access.voiceFailed(problem);
  }

  function retry() {
    failures++;
    if (failures >= MAX_FAILURES) {
      giveUp('unavailable');
    } else {
      startTimer = setTimeout(listen, RETRY_MS * failures);
    }
  }

  function phrases(): string[] {
    const { targets, awaitingYes, awaitingCancel } = access.store.getState();
    const own = access.ownWords();
    const usual = !own || own.usualToo;
    if (awaitingCancel) {
      return [
        ...(own ? [own.no] : []),
        ...(usual ? ['cancel', 'no', 'stop'] : []),
      ];
    }
    const name = access.name();
    return [
      ...(awaitingYes && own ? [own.yes, own.no] : []),
      ...(awaitingYes && usual ? ['yes', 'no', 'cancel'] : []),
      ...(name ? [name.say] : []),
      ...NUMBER_WORDS.slice(0, targets.length + 1),
      ...targets.map(t => t.label),
      ...access.allCommands().map(c => c.phrase),
      'go back',
      'emergency',
      'keypad',
      'close',
    ];
  }

  async function listen() {
    clearTimeout(phraseTimer);
    const current = ++run;
    const isStale = () => current !== run;
    const startedAt = Date.now();
    /** Heard, but not acted on yet. */
    let unfinished: { text: string; others: string[] } | null = null;

    const finish = (text: string, others: string[]) => {
      if (isStale()) {
        return;
      }
      access.submitSpoken(text, others);
      // Still current means nothing matched: start afresh for the next phrase.
      if (!isStale()) {
        engine.stop();
        listen();
      }
    };

    try {
      await engine.start(phrases(), {
        onHeard(text, isFinal, others = []) {
          if (isStale() || text.trim() === '') {
            return;
          }
          failures = 0;
          unfinished = { text, others };
          access.hearing(text, others);
          if (isStale()) {
            // That was "cancel".
            return;
          }
          clearTimeout(phraseTimer);
          if (isFinal) {
            finish(text, others);
          } else {
            phraseTimer = setTimeout(
              () => finish(text, others),
              PHRASE_PAUSE_MS,
            );
          }
        },
        onEnded(reason) {
          if (isStale()) {
            return;
          }
          // Android can end with an empty result right after hearing words. After
          // an error they may be cut short ("yes, I told…"), so ask again.
          if (reason === 'silence' && unfinished) {
            finish(unfinished.text, unfinished.others);
            return;
          }
          const quick = Date.now() - startedAt < QUICK_END_MS;
          if (reason === 'error' || quick) {
            retry();
          } else {
            failures = 0;
            listen();
          }
        },
      });
    } catch {
      if (!isStale()) {
        retry();
      }
    }
  }

  async function begin() {
    const current = ++run;
    failures = 0;
    let granted = false;
    askingPermission = true;
    try {
      granted = await engine.requestPermission();
    } catch {
      // Treated as denied below.
    }
    askingPermission = false;
    if (current !== run) {
      return;
    }
    if (!granted) {
      giveUp('denied');
    } else if (access.store.getState().paused) {
      // Listening begins when the app is back in front.
      active = false;
    } else {
      listen();
    }
  }

  return access.store.subscribe((state, previous) => {
    const wanted =
      state.listening &&
      (state.pending === null || state.awaitingYes || state.awaitingCancel) &&
      state.voiceProblem === null &&
      !state.paused;
    // On Android the permission prompt itself puts the app in the background.
    const prompting = askingPermission && state.paused && state.listening;
    // Words meant for the old screen or question must not reach the new one.
    const changed =
      state.screenChanges !== previous.screenChanges ||
      state.pending !== previous.pending;
    if (active && !prompting && (!wanted || changed)) {
      stop();
    }
    if (state.pending && state.pending !== previous.pending) {
      const canHear = state.listening && state.voiceProblem === null;
      const text = readbackText(state.pending, canHear, access.ownWords());
      const finished = engine.speak(text);
      if (finished) {
        access.readingAloud(finished, spokenMs(text));
      }
    } else if (previous.pending && !state.pending) {
      engine.stopSpeaking();
    }
    if (wanted && !active) {
      active = true;
      startTimer = setTimeout(begin, previous.listening ? RESUME_MS : 0);
    }
  });
}

import { saysOwn, type OwnWords } from './listening';
import { NUMBER_WORDS, resolve } from './resolve';
import {
  needsYes,
  type Command,
  type Kicker,
  type NumberedTarget,
  type Pending,
  type Resolution,
} from './types';

/** What recognisers write when someone says a bare number. */
const SOUNDS_LIKE: Record<string, string> = {
  won: 'one',
  to: 'two',
  too: 'two',
  tree: 'three',
  for: 'four',
  ate: 'eight',
  oh: 'zero',
  clothes: 'close',
};

const LEAD_IN =
  /^(?:please|open|show|show me|go to|take me to|switch to|change to|call|number|option|press|the|my)\s+/;

/** The phrase as heard, then with lead-ins such as "open the" removed. */
function candidates(text: string): string[] {
  let phrase = text
    .trim()
    .toLowerCase()
    .replace(/[.,!?]+$/, '')
    .replace(/\s+please$/, '')
    .replace(/\s+(?:tab|page|screen)$/, '')
    // "S.O.S" and "S O S" are one word.
    .replace(/\b([a-z])[.\s]+(?=[a-z]\b)/g, '$1')
    // "1 0 8" is one number.
    .replace(/(\d)\s+(?=\d)/g, '$1');
  const phrases: string[] = [];
  for (;;) {
    phrases.push(phrase);
    if (SOUNDS_LIKE[phrase]) {
      phrases.push(SOUNDS_LIKE[phrase]);
    }
    const shorter = phrase.replace(LEAD_IN, '');
    if (shorter === phrase) {
      return phrases;
    }
    phrase = shorter;
  }
}

/**
 * Resolves recognised speech. Stricter than typed or tapped input: labels must
 * match from the start of a word, so a stray "a" or "and" cannot start a call.
 * `others` are the recogniser's next guesses, tried in order if `text` matches
 * nothing. A number that is not on screen is a miss, not a reason to guess.
 */
export function resolveSpoken(
  text: string,
  targets: readonly NumberedTarget[],
  commands: readonly Command[],
  others: readonly string[] = [],
): Resolution {
  const tried = candidates(text);
  for (const phrase of tried) {
    const result = resolve(phrase, targets, commands, { wordStart: true });
    if (result.type !== 'none') {
      return result;
    }
  }
  const isNumber = tried.some(
    phrase =>
      /^\d+$/.test(phrase) ||
      (NUMBER_WORDS as readonly string[]).includes(phrase),
  );
  if (!isNumber) {
    for (const other of others) {
      const result = resolveSpoken(other, targets, commands);
      if (result.type !== 'none') {
        return result;
      }
    }
  }
  return { type: 'none', heard: tried[0] };
}

/**
 * An answer to "Say yes to call". The whole phrase must be an answer, so that
 * "yes, I told them" in a conversation nearby does not place a call. The
 * person's own words count wherever they are, and may be the only ones.
 */
export function answerTo(
  text: string,
  own: OwnWords | null = null,
): 'yes' | 'no' | null {
  if (own) {
    if (saysOwn(text, own.no)) {
      return 'no';
    }
    if (saysOwn(text, own.yes)) {
      return 'yes';
    }
    if (!own.usualToo) {
      return null;
    }
  }
  const said =
    text
      .toLowerCase()
      .match(/[\p{L}']+/gu)
      ?.join(' ') ?? '';
  if (
    /^(?:yes|yeah|yep|haan|confirm)(?: (?:yes|please|call|send|it|now))*$/.test(
      said,
    )
  ) {
    return 'yes';
  }
  return /^(?:no|nope|nahi|cancel|stop|don't)(?: (?:no|please|cancel|stop|call|send|it))*$/.test(
    said,
  )
    ? 'no'
    : null;
}

/**
 * After "Cancel if wrong." anything that ends in "cancel" counts, because
 * stopping is always safe and there may be talk nearby.
 */
export function saysCancel(text: string, own: OwnWords | null = null): boolean {
  return (
    answerTo(text, own) === 'no' ||
    ((!own || own.usualToo) &&
      /\bcancel(?: (?:it|that|this|please))?[\s.!?]*$/i.test(text))
  );
}

/** Verb to say, and the word it replaces at the start of the label. */
const SAY: Record<Kicker, [verb: string, replaces?: string]> = {
  OPENING: ['Opening', 'view'],
  CALLING: ['Calling', 'call'],
  'CONFIRM SHARE': ['Sharing', 'share'],
  SENDING: ['Sending', 'send'],
  'GOING BACK': ['Going back', 'go back'],
  'ROUTE TO': ['Route to'],
  REVEALING: ['Revealing'],
  HIDING: ['Hiding'],
  SAVING: ['Saving', 'save'],
  STARTING: ['Starting', 'start'],
  SHOWING: ['Showing'],
  CHOOSING: ['Choosing'],
  PLAYING: ['Playing', 'listen'],
  LINKING: ['Linking', 'link'],
  UNLINKING: ['Unlinking', 'unlink'],
  TRYING: ['Trying', 'try'],
};

/**
 * "Opening Aadhaar card. Cancel if wrong." or "Call Police 1 0 0? Say yes to
 * call." The microphone opens right after the last word, so that word must
 * never be an answer. Without a microphone the first ends in "Cancel?", which
 * is for the button. The person's own words are on the screen, never read out.
 */
export function readbackText(
  { kicker, label }: Pick<Pending, 'kicker' | 'label'>,
  canHear = true,
  own: OwnWords | null = null,
) {
  const ownOnly = own !== null && !own.usualToo;
  const [verb, replaces] = SAY[kicker];
  let rest = label;
  if (replaces && label.toLowerCase().startsWith(replaces)) {
    rest = label.slice(replaces.length).trim();
  }
  rest = rest.replace(/\s*\+\s*/g, ' and ').replace(/\s*—\s*/g, ', ');
  if (kicker === 'CALLING') {
    // "1 0 8", not "one hundred and eight".
    rest = rest.replace(/\d+/g, digits => digits.split('').join(' '));
  }
  if (needsYes({ kicker }) && replaces) {
    const ask = replaces[0].toUpperCase() + replaces.slice(1);
    return `${ask} ${rest}? Say ${
      ownOnly ? 'your words' : 'yes'
    } to ${replaces}.`;
  }
  const doing = `${[verb, rest].filter(Boolean).join(' ')}.`;
  if (!canHear) {
    return `${doing} Cancel?`;
  }
  return ownOnly ? doing : `${doing} Cancel if wrong.`;
}

/** Roughly how long the text takes to say, so the bar drains in step with it. */
export function spokenMs(text: string): number {
  return 350 + text.length * 70;
}

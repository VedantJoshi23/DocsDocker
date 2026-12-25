import type { Command, NumberedTarget, PanelPart, Resolution } from './types';

export const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
] as const;

const BACK_WORDS = ['back', 'go back'];
export const EMERGENCY_WORDS = ['emergency', 'sos'];

/** What can be said to the listening panel itself. */
const PANEL_WORDS: Record<string, PanelPart> = {
  keypad: 'keypad',
  'key pad': 'keypad',
  'number pad': 'keypad',
  phrases: 'phrases',
  'close keypad': 'phrases',
  'close key pad': 'phrases',
  'hide keypad': 'phrases',
  close: 'closed',
  'stop listening': 'closed',
  'close speak': 'closed',
  'close speaker': 'closed',
};

function normalise(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?]+$/, '');
}

/** Recognisers choose their own spelling: "driving license", "Aadhar". */
const SPELLINGS: Record<string, string> = {
  license: 'licence',
  center: 'centre',
  aadhar: 'aadhaar',
  adhar: 'aadhaar',
  adhaar: 'aadhaar',
  acknowledgment: 'acknowledgement',
};

export const splitWords = (text: string) =>
  text.split(/[^\p{L}\p{N}]+/u).filter(word => word !== '');

/** Matches from the start of a word, wherever the recogniser put its spaces. */
function matchesSpoken(words: string[], query: string) {
  const spelled = (list: string[]) => list.map(w => SPELLINGS[w] ?? w);
  const said = spelled(splitWords(query)).join('');
  // Short sounds are too easily misheard to match part of a word.
  if (said.length < 3) {
    return said.length === 2 && words.includes(said);
  }
  const label = spelled(words);
  return label.some((_, i) => label.slice(i).join('').startsWith(said));
}

function matchesLabel(label: string, query: string, wordStart: boolean) {
  const text = label.toLowerCase();
  const words = splitWords(text);
  // Digits must match a whole token: "10" must not reach "Ambulance 108".
  if (/^\d+$/.test(query)) {
    return words.includes(query);
  }
  return wordStart ? matchesSpoken(words, query) : text.includes(query);
}

/**
 * Order: digit, number word, exact command, the panel itself, label substring,
 * emergency / sos, back.
 * A single digit or number word is only ever an index. If nothing on screen
 * has that number it is a miss, never a label match.
 */
export function resolve(
  input: string | number,
  targets: readonly NumberedTarget[],
  commands: readonly Command[] = [],
  { wordStart = false }: { wordStart?: boolean } = {},
): Resolution {
  const query = normalise(String(input));
  const none: Resolution = { type: 'none', heard: query };
  if (query === '') {
    return none;
  }

  const wordIndex = (NUMBER_WORDS as readonly string[]).indexOf(query);
  const isSingleDigit = /^\d$/.test(query);
  if (isSingleDigit || wordIndex >= 0) {
    const n = isSingleDigit ? Number(query) : wordIndex;
    const heard = NUMBER_WORDS[n];
    if (n === 0) {
      return { type: 'back', heard };
    }
    const target = targets.find(t => t.n === n);
    return target ? { type: 'target', heard, target } : { type: 'none', heard };
  }

  const command = commands.find(c => c.phrase.toLowerCase() === query);
  if (command) {
    return { type: 'command', heard: query, command };
  }
  if (Object.hasOwn(PANEL_WORDS, query)) {
    return { type: 'panel', heard: query, show: PANEL_WORDS[query] };
  }

  const target =
    (/^\d+$/.test(query)
      ? targets.find(t => t.n === Number(query))
      : undefined) ??
    targets.find(t => matchesLabel(t.label, query, wordStart));
  if (target) {
    return { type: 'target', heard: query, target };
  }
  if (EMERGENCY_WORDS.includes(query)) {
    return { type: 'emergency', heard: query };
  }
  if (BACK_WORDS.includes(query)) {
    return { type: 'back', heard: query };
  }
  return none;
}

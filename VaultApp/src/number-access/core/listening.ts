import { EMERGENCY_WORDS, splitWords } from './resolve';

/**
 * Answers of the person's own choosing. Talk nearby is full of "yes" and "no",
 * but nobody happens to say "mango tree".
 */
export interface OwnWords {
  yes: string;
  no: string;
  /** "Yes" and "no" count as well. */
  usualToo: boolean;
}

/** Letters only, wherever the recogniser put its spaces and full stops. */
const joined = (text: string) => splitWords(text.toLowerCase()).join('');

/** They are rare enough to count in the middle of other talk. */
export const saysOwn = (text: string, words: string) =>
  joined(text).includes(joined(words));

/** The first of them has been heard, so the rest may follow. */
export const beginsOwn = (text: string, words: string) =>
  saysOwn(text, splitWords(words)[0]);

/** Why these words would not do, or null if they are fine. */
export function wordsProblem(yes: string, no: string): string | null {
  for (const words of [yes, no]) {
    const count = splitWords(words).length;
    if (count < 2 || joined(words).length < 6) {
      return 'Use two or three words for each, so that nobody says them by chance.';
    }
  }
  return saysOwn(yes, no) || saysOwn(no, yes)
    ? 'The two answers are too much alike.'
    : null;
}

/** What the app is called when it is spoken to. */
export interface SpokenName {
  /** For the recogniser, as a word to expect. */
  say: string;
  /** Every way it may be written, in small letters without spaces. */
  written: RegExp;
}

/** A word it does not know, a recogniser writes as up to this many others. */
const NAME_PARTS = 3;

/**
 * What was said after the name, the latest first: "he said Oritra, open info"
 * gives ["open info"]. Null if the name was not said at all.
 */
export function afterName(
  text: string,
  { written }: Pick<SpokenName, 'written'>,
): string[] | null {
  const words = text.trim().split(/\s+/);
  const rests: string[] = [];
  for (let from = 0; from < words.length; from++) {
    for (let to = from + 1; to <= from + NAME_PARTS; to++) {
      if (written.test(joined(words.slice(from, to).join(' ')))) {
        rests.unshift(words.slice(to).join(' '));
        break;
      }
    }
  }
  return rests.length > 0 ? rests.filter(rest => rest !== '') : null;
}

/** Help must not depend on remembering a name first. */
export const saysEmergency = (text: string) =>
  EMERGENCY_WORDS.includes(joined(text));

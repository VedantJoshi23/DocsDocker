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

/**
 * What was said after the name, the latest first: "he said Vault, open info"
 * gives ["open info"]. Null if the name was not said at all.
 */
export function afterName(
  text: string,
  names: readonly string[],
): string[] | null {
  const words = text.trim().split(/\s+/);
  const rests = words.flatMap((word, i) =>
    names.includes(joined(word)) ? [words.slice(i + 1).join(' ')] : [],
  );
  return rests.length > 0 ? rests.reverse().filter(rest => rest !== '') : null;
}

/** Help must not depend on remembering a name first. */
export const saysEmergency = (text: string) =>
  EMERGENCY_WORDS.includes(joined(text));

import { generateMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';

/** Twelve ordinary English words, drawn at random. They open a backup. */
export const newWords = () => generateMnemonic(wordlist);

export const tidyWords = (typed: string) =>
  typed
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
    .join(' ');

/** What is wrong with typed words, or null. The last word checks the others. */
export function problemWith(typed: string): string | null {
  const words = tidyWords(typed).split(' ').filter(Boolean);
  const unknown = words.find(word => !wordlist.includes(word));
  if (unknown) {
    return `“${unknown}” is not one of the words. Please look at the paper again.`;
  }
  if (words.length !== 12) {
    return `There should be 12 words. You have typed ${words.length}.`;
  }
  return validateMnemonic(words.join(' '), wordlist)
    ? null
    : 'One of the words is wrong, or they are not in the right order.';
}

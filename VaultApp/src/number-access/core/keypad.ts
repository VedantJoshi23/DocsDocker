import type { Command, NumberedTarget } from './types';

export interface KeypadKey {
  text: string;
  /** For screen readers, where the text alone is not enough. */
  spoken: string;
  submit: string | number;
}

export interface KeypadPage {
  /** What the key that leads here says. */
  name: string;
  spokenName: string;
  /** Each group starts on a new row. */
  groups: KeypadKey[][];
}

const PER_PAGE = 9;

const numberKeys = (from: number, to: number): KeypadKey[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    text: String(from + i),
    spoken: String(from + i),
    submit: from + i,
  }));

/** Several phrases can mean the same thing ("info", "information"): one key. */
function commandKeys(commands: readonly Command[]): KeypadKey[] {
  return commands
    .filter((c, i) => commands.findIndex(d => d.label === c.label) === i)
    .map(({ phrase, label }) => ({
      text: phrase.toUpperCase(),
      spoken: label,
      submit: phrase,
    }));
}

/**
 * Everything that can be reached without a voice: 1 to 9, any higher numbers on
 * this screen, then the things that have names but no numbers (tabs, filters).
 */
export function keypadPages(
  targets: readonly NumberedTarget[],
  globalCommands: readonly Command[],
  screenCommands: readonly Command[],
): KeypadPage[] {
  const pages: KeypadPage[] = [
    {
      name: '1–9',
      spokenName: 'Numbers 1 to 9',
      groups: [numberKeys(1, PER_PAGE)],
    },
  ];
  for (let from = PER_PAGE + 1; from <= targets.length; from += PER_PAGE) {
    const to = Math.min(from + PER_PAGE - 1, targets.length);
    pages.push({
      name: from === to ? `${from}` : `${from}–${to}`,
      spokenName: from === to ? `Number ${from}` : `Numbers ${from} to ${to}`,
      groups: [numberKeys(from, to)],
    });
  }
  const groups = [globalCommands, screenCommands]
    .map(commandKeys)
    .filter(keys => keys.length > 0);
  if (groups.length > 0) {
    pages.push({ name: 'MORE', spokenName: 'More', groups });
  }
  return pages;
}

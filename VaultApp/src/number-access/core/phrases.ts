import { NUMBER_WORDS } from './resolve';
import type { Command, NumberedTarget } from './types';

/** The first and fourth numbers, one name, one command, and back. */
export function suggestPhrases(
  targets: readonly NumberedTarget[],
  commands: readonly Command[] = [],
): string[] {
  const phrases: string[] = [];
  for (const target of [targets[0], targets[3]]) {
    if (target) {
      phrases.push(NUMBER_WORDS[target.n]);
    }
  }
  const name = targets
    .map(t => t.label.split(' ')[0])
    .find(word => word.length > 3);
  if (name) {
    phrases.push(name);
  }
  const command = commands.find(c => !c.active);
  if (command) {
    phrases.push(command.phrase);
  }
  return [...phrases, 'go back'];
}

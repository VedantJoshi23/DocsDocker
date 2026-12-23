import type { NumberedTarget, Target } from './types';

/** Numbers are positional, start at 1, and exist only in this output. */
export function numberTargets(targets: readonly Target[]): NumberedTarget[] {
  return targets.map((target, i) => ({ ...target, n: i + 1 }));
}

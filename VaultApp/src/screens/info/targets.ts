import { infoGroups } from '../../data/vault';
import type { Target } from '../../number-access';

/** Spoken order: the groups. Each toggles between revealed and masked. */
export function infoTargets(
  openGroups: Record<string, boolean>,
  setOpen: (group: string, open: boolean) => void,
): Target[] {
  return infoGroups.map(({ group }) => {
    const open = openGroups[group] === true;
    return {
      id: group,
      label: group,
      kicker: open ? 'HIDING' : 'REVEALING',
      run: () => setOpen(group, !open),
    };
  });
}

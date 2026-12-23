import type { Source, SourceKey } from '../../data/types';
import { infoGroups, sources } from '../../data/vault';
import type { Target } from '../../number-access';

export const sourceTargetId = (key: SourceKey) => `source:${key}`;

/**
 * Spoken order: the groups, each toggling between revealed and masked, then the
 * connected sources, each toggling between linked and not.
 */
export function infoTargets(
  openGroups: Record<string, boolean>,
  setOpen: (group: string, open: boolean) => void,
  linked: Record<SourceKey, boolean>,
  link: (source: Source, link: boolean) => void,
): Target[] {
  return [
    ...infoGroups.map(({ group }): Target => {
      const open = openGroups[group] === true;
      return {
        id: group,
        label: group,
        kicker: open ? 'HIDING' : 'REVEALING',
        run: () => setOpen(group, !open),
      };
    }),
    // The verb is in the label, so "link" can never unlink.
    ...sources.map(
      (source): Target => ({
        id: sourceTargetId(source.key),
        label: `${linked[source.key] ? 'Unlink' : 'Link'} ${source.name}`,
        kicker: linked[source.key] ? 'UNLINKING' : 'LINKING',
        run: () => link(source, !linked[source.key]),
      }),
    ),
  ];
}

import { useMemo, useRef } from 'react';
import { useScreenTargets, type Target } from '../number-access';

/**
 * For screens whose targets are rebuilt on every change, so that "save" always
 * saves what is on the screen. The numbers change only when the list does.
 */
export function useFormTargets(targets: Target[]) {
  const latest = useRef(targets);
  latest.current = targets;
  const ids = targets.map(t => `${t.id}=${t.label}`).join('|');
  const stable = useMemo(
    () =>
      latest.current.map(target => ({
        ...target,
        run: () => latest.current.find(t => t.id === target.id)?.run(),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ids],
  );
  return useScreenTargets(stable);
}

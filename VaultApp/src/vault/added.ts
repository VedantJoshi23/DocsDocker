import { useCallback } from 'react';
import { useFamily } from '../family/family';
import { firstName, useShown } from '../family/shown';
import { useSync } from '../sync/sync';
import { momentInWords } from './dates';
import type { Version } from './documents';

/** Says who added a file, from where and when, to the person holding the phone. */
export function useAdded() {
  const vault = useShown(s => s.vault);
  const relatives = useFamily(s => s.relatives);
  const me = useSync(s => s.account);
  return useCallback(
    ({ helper, cameFrom, addedAt }: Omit<Version, 'id'>) => {
      const who = () => {
        if (helper === null) {
          return vault ? `By ${firstName(vault.name)}` : 'By you';
        }
        if (helper === me) {
          return 'By you';
        }
        const name = relatives.find(r => r.account === helper)?.name;
        return !vault && name ? `By ${firstName(name)}` : 'By a nominee';
      };
      return [who(), cameFrom && `from ${cameFrom}`, momentInWords(addedAt)]
        .filter(Boolean)
        .join(', ');
    },
    [vault, relatives, me],
  );
}

import { documentsIn } from '../../data/vault';
import { open } from '../../navigation/navigate';
import type { Target } from '../../number-access';

/** Spoken order: the documents, in list order. */
export function categoryTargets(catId: string): Target[] {
  return documentsIn(catId).map(doc => ({
    id: doc.id,
    label: doc.title,
    kicker: 'OPENING',
    run: () =>
      open({ name: 'Document', params: { docId: doc.id, fromCat: catId } }),
  }));
}

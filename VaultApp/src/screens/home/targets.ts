import type { VaultDocument } from '../../data/types';
import { categories, recentDocuments } from '../../data/vault';
import { open } from '../../navigation/navigate';
import type { Target } from '../../number-access';

export const categoryTargetId = (id: string) => `category:${id}`;
export const documentTargetId = (id: string) => `document:${id}`;
export const EMERGENCY_TARGET_ID = 'emergency';

/** No fromCat: a document opened from Home goes back to Home. */
const documentTarget = (doc: VaultDocument): Target => ({
  id: documentTargetId(doc.id),
  label: doc.title,
  kicker: 'OPENING',
  run: () => open({ name: 'Document', params: { docId: doc.id } }),
});

const emergencyTarget: Target = {
  id: EMERGENCY_TARGET_ID,
  label: 'Emergency profile',
  kicker: 'OPENING',
  run: () => open({ name: 'Emergency' }),
};

/** Spoken order: categories, recents, emergency profile. */
export const homeTargets: Target[] = [
  ...categories.map(
    (category): Target => ({
      id: categoryTargetId(category.id),
      label: category.name,
      kicker: 'OPENING',
      run: () => open({ name: 'Category', params: { catId: category.id } }),
    }),
  ),
  ...recentDocuments.map(documentTarget),
  emergencyTarget,
];

/** While searching: the results, then the emergency profile. */
export const searchTargets = (results: VaultDocument[]): Target[] => [
  ...results.map(documentTarget),
  emergencyTarget,
];

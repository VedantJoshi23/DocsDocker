import { copy } from '../../data/vault';
import type { Target } from '../../number-access';
import { saveOffline, showToast } from '../../store/appStore';

/** Spoken order: view, share, save offline. `tile` is the visible label. */
export const documentActions = (
  docId: string,
): (Target & { tile: string })[] => [
  {
    id: 'view',
    tile: 'VIEW',
    label: 'View full document',
    kicker: 'OPENING',
    run: () => showToast(copy.toasts.view),
  },
  {
    id: 'share',
    tile: 'SHARE',
    label: 'Share a copy',
    kicker: 'CONFIRM SHARE',
    run: () => showToast(copy.toasts.share),
  },
  {
    id: 'offline',
    tile: 'OFFLINE',
    label: 'Save offline',
    kicker: 'SAVING',
    run: () => {
      saveOffline(docId);
      showToast('Demo: no file was saved');
    },
  },
];

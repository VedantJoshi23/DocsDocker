import type { Place } from '../../data/types';
import { copy } from '../../data/vault';
import type { Target } from '../../number-access';
import { callWithToast } from '../../services/callWithToast';
import { showToast } from '../../store/appStore';

/** Spoken order: navigate, call. `tile` is the visible label. */
export const routeActions = (place: Place): (Target & { tile: string })[] => [
  {
    id: 'navigate',
    tile: 'NAVIGATE',
    label: 'Start navigation',
    kicker: 'STARTING',
    run: () => showToast(copy.toasts.navigate),
  },
  {
    id: 'call',
    tile: `CALL ${place.phone}`,
    label: 'Call this place',
    kicker: 'CALLING',
    run: () => callWithToast(place.phone),
  },
];

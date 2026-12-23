import type { Place } from '../../data/types';
import { ALL_PLACES, nearbyFilters } from '../../data/vault';
import { open } from '../../navigation/navigate';
import type { Command, Target } from '../../number-access';
import { setNearFilter } from '../../store/appStore';

/** Spoken order: the filtered places, in list order. */
export function nearbyTargets(places: Place[]): Target[] {
  return places.map(place => ({
    id: place.id,
    label: place.name,
    kicker: 'ROUTE TO',
    run: () => open({ name: 'Route', params: { placeId: place.id } }),
  }));
}

/** Filters can be spoken by name; they are deliberately not numbered. */
export function filterCommands(selected: string): Command[] {
  return nearbyFilters.map(filter => ({
    phrase: filter.toLowerCase(),
    label:
      filter === ALL_PLACES
        ? 'All places'
        : `${filter.charAt(0)}${filter.slice(1).toLowerCase()} only`,
    kicker: 'SHOWING',
    active: filter === selected,
    run: () => setNearFilter(filter),
  }));
}

import type { Fix } from '../native/NativeVaultHelp';
import { metresBetween, type Point } from './geo';
import saved from './savedPlaces.json';

export type Kind =
  | 'HOSPITAL'
  | 'CLINIC'
  | 'PHARMACY'
  | 'POLICE'
  | 'FIRE'
  | 'BLOOD BANK'
  | 'OTHER';

export const kinds: { id: Kind; name: string }[] = [
  { id: 'HOSPITAL', name: 'Hospital' },
  { id: 'CLINIC', name: 'Clinic or doctor' },
  { id: 'PHARMACY', name: 'Pharmacy' },
  { id: 'POLICE', name: 'Police' },
  { id: 'FIRE', name: 'Fire station' },
  { id: 'BLOOD BANK', name: 'Blood bank' },
  { id: 'OTHER', name: 'Something else' },
];

export const kindName = (id: Kind) => kinds.find(k => k.id === id)?.name ?? id;

export interface Place extends Point {
  id: string;
  name: string;
  kind: Kind;
  phone: string | null;
  /** Added by the family, not from OpenStreetMap. */
  own: boolean;
}

/** From OpenStreetMap. scripts/map/places.py makes the list. */
export const savedPlaces: Place[] = (
  saved as [string, string, string, number, number, string][]
).map(([id, name, kind, latitude, longitude, phone]) => ({
  id,
  name,
  kind: kind as Kind,
  latitude,
  longitude,
  phone: phone || null,
  own: false,
}));

export interface NearPlace extends Place {
  /** In metres and in a straight line; null while the position is not known. */
  away: number | null;
}

/** The nearest first. Without a position, by name. */
export function nearest(
  places: Place[],
  from: Point | null,
  kind: Kind | null,
): NearPlace[] {
  return places
    .filter(place => kind === null || place.kind === kind)
    .map(place => ({ ...place, away: from && metresBetween(from, place) }))
    .sort((a, b) =>
      a.away !== null && b.away !== null
        ? a.away - b.away
        : a.name.localeCompare(b.name),
    );
}

/** For the emergency page, which knows only the places on the saved map. */
export const nearestHospital = (fix: Fix) =>
  nearest(savedPlaces, fix, 'HOSPITAL')[0];

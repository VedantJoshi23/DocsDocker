import type { Point } from './geo';

/** What the saved map covers. The same box as in scripts/map/make-map.sh. */
export const AREA = {
  name: 'Ahmedabad and Gandhinagar',
  west: 72.35,
  south: 22.85,
  east: 72.85,
  north: 23.35,
};

export const inArea = ({ latitude, longitude }: Point) =>
  longitude >= AREA.west &&
  longitude <= AREA.east &&
  latitude >= AREA.south &&
  latitude <= AREA.north;

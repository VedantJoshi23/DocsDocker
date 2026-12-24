export interface Point {
  latitude: number;
  longitude: number;
}

const METRES_PER_DEGREE = 111_195;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** East and north of `origin` in metres. Exact enough within one city. */
export function offset(origin: Point, to: Point): [x: number, y: number] {
  return [
    (to.longitude - origin.longitude) *
      METRES_PER_DEGREE *
      Math.cos(rad(origin.latitude)),
    (to.latitude - origin.latitude) * METRES_PER_DEGREE,
  ];
}

export function metresBetween(a: Point, b: Point): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * (METRES_PER_DEGREE / rad(1)) * Math.asin(Math.sqrt(h));
}

/** 0 is north, 90 is east. */
export function bearing(from: Point, to: Point): number {
  const [x, y] = offset(from, to);
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
}

/** The smallest box around the points: west, south, east, north. */
export function around(points: Point[]): [number, number, number, number] {
  const lons = points.map(p => p.longitude);
  const lats = points.map(p => p.latitude);
  return [
    Math.min(...lons),
    Math.min(...lats),
    Math.max(...lons),
    Math.max(...lats),
  ];
}

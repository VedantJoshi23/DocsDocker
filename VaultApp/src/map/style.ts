import type {
  Expression,
  LayerSpecification,
  StyleSpecification,
} from '@maplibre/maplibre-react-native';
import { colors } from '../theme';

/**
 * The map in Oritra's own colours. Everything it needs is inside the app: there
 * is no web address in here, so looking at the map tells nobody anything.
 */
const FONT = ['Noto Sans Regular'];

/** The font has only Latin letters; other names would show as nothing. */
const name = [
  'case',
  ['has', 'name:en'],
  ['get', 'name:en'],
  ['has', 'script'],
  '',
  ['get', 'name'],
] as unknown as Expression;

const isKind = (...kinds: string[]) =>
  ['in', ['get', 'kind'], ['literal', kinds]] as never;

const IS_AREA = [
  'in',
  ['geometry-type'],
  ['literal', ['Polygon', 'MultiPolygon']],
];

const wide = (...stops: number[]) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], ...stops] as never;

const road = (
  id: string,
  kinds: string[],
  color: string,
  ...stops: number[]
): LayerSpecification => ({
  id,
  type: 'line',
  source: 'map',
  'source-layer': 'roads',
  filter: isKind(...kinds),
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': color, 'line-width': wide(...stops) },
});

const area = (
  id: string,
  layer: string,
  color: string,
  kinds?: string[],
): LayerSpecification => ({
  id,
  type: 'fill',
  source: 'map',
  'source-layer': layer,
  // The middle lines of rivers are in here too; filled, they flood the city.
  filter: (kinds ? ['all', IS_AREA, isKind(...kinds)] : IS_AREA) as never,
  paint: { 'fill-color': color },
});

const words = {
  'text-color': colors.accent800,
  'text-halo-color': colors.bg,
  'text-halo-width': 1.5,
};

const MAJOR = ['highway', 'major_road'];

export const mapStyle: StyleSpecification = {
  version: 8,
  glyphs: 'asset://map/fonts/{fontstack}/{range}.pbf',
  sources: {
    map: { type: 'vector', url: 'pmtiles://asset://map/map.pmtiles' },
  },
  layers: [
    {
      id: 'ground',
      type: 'background',
      paint: { 'background-color': colors.bg },
    },
    area('green', 'landuse', '#e4ebe4', [
      'park',
      'garden',
      'wood',
      'forest',
      'grassland',
      'nature_reserve',
      'recreation_ground',
      'golf_course',
    ]),
    area('hospitals', 'landuse', colors.accent200, ['hospital']),
    area('water', 'water', '#bcd7ee'),
    { ...area('buildings', 'buildings', colors.surface), minzoom: 14 } as never,
    road('rails', ['rail'], colors.ink45, 10, 0.5, 16, 1.5),
    { ...road('paths', ['path'], '#d5d8dc', 14, 0.5, 18, 3), minzoom: 14 },
    road('small-edge', ['minor_road', 'other'], '#c9d2db', 12, 0.8, 18, 13),
    road('small', ['minor_road', 'other'], '#ffffff', 12, 0.3, 18, 10),
    road('major-edge', MAJOR, colors.accent400, 9, 1.4, 18, 24),
    road('major', MAJOR, colors.accent200, 9, 0.7, 18, 20),
    {
      id: 'road-names',
      type: 'symbol',
      source: 'map',
      'source-layer': 'roads',
      minzoom: 13,
      filter: isKind(...MAJOR, 'minor_road'),
      layout: {
        'symbol-placement': 'line',
        'text-field': name as never,
        'text-font': FONT,
        'text-size': wide(13, 11, 18, 16),
      },
      paint: words,
    },
    {
      id: 'area-names',
      type: 'symbol',
      source: 'map',
      'source-layer': 'places',
      layout: {
        'text-field': name as never,
        'text-font': FONT,
        'text-size': wide(9, 12, 15, 17),
        'text-max-width': 8,
      },
      paint: words,
    },
  ],
};

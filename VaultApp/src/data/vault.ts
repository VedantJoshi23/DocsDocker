import seed from './seed_data.json';
import type {
  Category,
  Place,
  Source,
  SourceKey,
  VaultDocument,
} from './types';

export const copy = seed.copy;
export const user = seed.user;
export const contacts = seed.contacts;
export const services = seed.services;
export const location = seed.location;
export const sosScript = seed.sosScript;
export const infoGroups = seed.infoGroups;
export const defaultPrefs = seed.prefs;

export const categories: Category[] = seed.categories;
export const documents = seed.documents as VaultDocument[];

export function documentById(id: string): VaultDocument {
  const doc = documents.find(d => d.id === id);
  if (!doc) {
    throw new Error(`Unknown document: ${id}`);
  }
  return doc;
}

export function categoryById(id: string): Category {
  const category = categories.find(c => c.id === id);
  if (!category) {
    throw new Error(`Unknown category: ${id}`);
  }
  return category;
}

export function documentsIn(categoryId: string): VaultDocument[] {
  return documents.filter(d => d.cat === categoryId);
}

export const recentDocuments: VaultDocument[] = seed.recents.map(documentById);

/** The seed line carries a literal count; the real one comes from the list. */
export const homeMeta = copy.homeMeta.replace(/^\d+/, `${documents.length}`);

const recordCount = infoGroups.reduce((n, g) => n + g.items.length, 0);

/** The seed line says 28; the header shows how many records there are. */
export const infoMeta = copy.infoMeta.replace(/^\d+/, `${recordCount}`);

/** STUB: the seed line names a 42 MB map pack; there is none, so it says so. */
export const nearbyMeta = seed.nearbyMeta.replace(
  / · .*/,
  ' · Demo: no map is downloaded',
);

export const nearbyFilters = seed.nearbyFilters;
export const ALL_PLACES = 'ALL';
const places: Place[] = seed.places;

export function placesOfType(filter: string): Place[] {
  return filter === ALL_PLACES ? places : places.filter(p => p.type === filter);
}

export function placeById(id: string): Place {
  const place = places.find(p => p.id === id);
  if (!place) {
    throw new Error(`Unknown place: ${id}`);
  }
  return place;
}

/** Where documents come from; "{n}" in a note is how many each one holds. */
export const sources: Source[] = seed.sources.map(source => ({
  key: source.key as SourceKey,
  name: source.name,
  note: source.note.replace(
    '{n}',
    `${documents.filter(d => d.source === source.countsSource).length}`,
  ),
}));

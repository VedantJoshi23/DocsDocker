import { create } from 'zustand';
import { openedStorage } from '../lock/lockStore';
import { randomHex } from '../lock/random';
import { savedPlaces, type Kind, type Place } from '../map/places';

export interface OwnPlace extends Place {
  changedAt: string;
}

/** The places the family has added. */
export const usePlaces = create<{ places: OwnPlace[] }>(() => ({
  places: [],
}));

export const clearPlaces = () => usePlaces.setState({ places: [] });

export async function loadPlaces() {
  const { rows } = await openedStorage().execute(
    'SELECT * FROM place WHERE removed_at IS NULL ORDER BY added_at, rowid',
  );
  usePlaces.setState({
    places: rows.map(row => ({
      id: String(row.id),
      name: String(row.name),
      kind: String(row.kind) as Kind,
      phone: row.phone == null ? null : String(row.phone),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      own: true,
      changedAt: String(row.changed_at),
    })),
  });
}

export const findPlace = (own: Place[], id: string): Place | undefined =>
  own.find(p => p.id === id) ?? savedPlaces.find(p => p.id === id);

export async function savePlace(
  id: string | undefined,
  place: Pick<Place, 'name' | 'kind' | 'phone' | 'latitude' | 'longitude'>,
) {
  const at = new Date().toISOString();
  const values = [
    place.name.trim(),
    place.kind,
    place.phone?.trim() || null,
    place.latitude,
    place.longitude,
    at,
  ];
  if (id) {
    await openedStorage().execute(
      `UPDATE place SET name = ?, kind = ?, phone = ?, latitude = ?,
         longitude = ?, changed_at = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await openedStorage().execute(
      `INSERT INTO place
         (name, kind, phone, latitude, longitude, changed_at, added_at, id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values, at, randomHex(16)],
    );
  }
  await loadPlaces();
}

export async function removePlace(id: string) {
  const at = new Date().toISOString();
  await openedStorage().execute(
    `UPDATE place SET name = '', phone = NULL, latitude = 0, longitude = 0,
       changed_at = ?, removed_at = ? WHERE id = ?`,
    [at, at, id],
  );
  await loadPlaces();
}

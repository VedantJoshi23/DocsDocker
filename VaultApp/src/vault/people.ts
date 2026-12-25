import type { Scalar } from '@op-engineering/op-sqlite';
import { create } from 'zustand';
import { keepCards, type Card } from '../emergency/card';
import { shownStorage } from '../family/shown';
import { openedStorage } from '../lock/lockStore';
import { randomHex } from '../lock/random';
import type { Storage } from '../storage/storage';
import type { Day } from './dates';
import { say } from './message';

/** What an emergency calls for. Everything but the name may be missing. */
export interface PersonDetails {
  name: string;
  born: Day | null;
  blood: string | null;
  allergies: string | null;
  illnesses: string | null;
  medicines: string | null;
  abha: string | null;
  home: string | null;
  wayThere: string | null;
}

export interface Person extends PersonDetails {
  id: string;
  /** The person whose vault this is. The others have no phone of their own. */
  owner: boolean;
  changedAt: string;
}

export interface Contact {
  id: string;
  personId: string;
  name: string;
  relation: string | null;
  phone: string;
  changedAt: string;
}

/** A line the person typed in, such as a wedding anniversary. */
export interface Note {
  id: string;
  personId: string;
  section: string;
  label: string;
  value: string;
  changedAt: string;
}

interface PeopleState {
  /** The owner first, if they have filled in their details; null until read. */
  people: Person[] | null;
  contacts: Contact[];
  notes: Note[];
}

const nothing: PeopleState = { people: null, contacts: [], notes: [] };

export const usePeople = create<PeopleState>(() => nothing);

/** The name of someone looked after; null for the owner's own things. */
export const nameOf = (people: Person[] | null, personId: string | null) =>
  people?.find(p => p.id === personId && !p.owner)?.name ?? null;

export const clearPeople = () => usePeople.setState(nothing);

const text = (value: Scalar) => (value == null ? null : String(value));

function cardOf(person: Person, contacts: Contact[], owner?: Person): Card {
  const { id, name, born, blood, allergies, illnesses, medicines } = person;
  const of = (whose?: string) => contacts.filter(c => c.personId === whose);
  // Whoever looks after someone calls their own family, unless told otherwise.
  const own = of(id);
  return {
    id,
    owner: person.owner,
    name,
    born,
    blood,
    allergies,
    illnesses,
    medicines,
    abha: person.abha?.slice(-4) ?? null,
    home: person.home,
    wayThere: person.wayThere,
    contacts: (own.length > 0 ? own : of(owner?.id)).map(c => ({
      id: c.id,
      name: c.name,
      relation: c.relation,
      phone: c.phone,
    })),
  };
}

async function readPeople(storage: Storage) {
  const [people, contacts, notes] = [
    await storage.execute(
      `SELECT * FROM person WHERE archived_at IS NULL
       ORDER BY is_owner DESC, added_at, rowid`,
    ),
    await storage.execute(
      'SELECT * FROM contact WHERE removed_at IS NULL ORDER BY added_at, rowid',
    ),
    await storage.execute(
      'SELECT * FROM note WHERE removed_at IS NULL ORDER BY added_at, rowid',
    ),
  ];
  return {
    people: people.rows.map(row => ({
      id: String(row.id),
      owner: row.is_owner === 1,
      name: String(row.name),
      born: text(row.born),
      blood: text(row.blood),
      allergies: text(row.allergies),
      illnesses: text(row.illnesses),
      medicines: text(row.medicines),
      abha: text(row.abha),
      home: text(row.home),
      wayThere: text(row.way_there),
      changedAt: String(row.changed_at),
    })),
    contacts: contacts.rows.map(row => ({
      id: String(row.id),
      personId: String(row.person_id),
      name: String(row.name),
      relation: text(row.relation),
      phone: String(row.phone),
      changedAt: String(row.changed_at),
    })),
    notes: notes.rows.map(row => ({
      id: String(row.id),
      personId: String(row.person_id),
      section: String(row.section),
      label: String(row.label),
      value: String(row.value),
      changedAt: String(row.changed_at),
    })),
  };
}

export async function loadPeople() {
  const storage = shownStorage();
  const next = await readPeople(storage);
  // Another vault may have been opened meanwhile.
  if (storage === shownStorage()) {
    usePeople.setState(next);
  }
  // The emergency page is about the owner of this phone, whatever is shown here.
  const own = openedStorage();
  const mine = storage === own ? next : await readPeople(own);
  const owner = mine.people.find(p => p.owner);
  const cards = mine.people.map(p => cardOf(p, mine.contacts, owner));
  await keepCards(cards).catch(() =>
    say('While Oritra is closed, the emergency page may show older details.'),
  );
}

const orNull = (value: string | null) => value?.trim() || null;

const now = () => new Date().toISOString();

/** Without an id it adds someone: the owner, or a person without a phone. */
export async function savePerson(
  who: { id: string } | { owner: boolean },
  details: PersonDetails,
): Promise<string> {
  const at = now();
  const id = 'id' in who ? who.id : randomHex(16);
  const values: Scalar[] = [
    details.name.trim(),
    details.born,
    details.blood,
    orNull(details.allergies),
    orNull(details.illnesses),
    orNull(details.medicines),
    orNull(details.abha),
    orNull(details.home),
    orNull(details.wayThere),
    at,
  ];
  if ('id' in who) {
    await shownStorage().execute(
      `UPDATE person SET name = ?, born = ?, blood = ?, allergies = ?,
         illnesses = ?, medicines = ?, abha = ?, home = ?, way_there = ?,
         changed_at = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await shownStorage().execute(
      `INSERT INTO person
         (name, born, blood, allergies, illnesses, medicines, abha, home,
          way_there, changed_at, added_at, id, is_owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values, at, id, who.owner ? 1 : 0],
    );
  }
  await loadPeople();
  return id;
}

export async function saveContact(
  who: { id: string } | { personId: string },
  contact: { name: string; relation: string; phone: string },
) {
  const at = now();
  const values: Scalar[] = [
    contact.name.trim(),
    orNull(contact.relation),
    contact.phone.trim(),
    at,
  ];
  if ('id' in who) {
    await shownStorage().execute(
      `UPDATE contact SET name = ?, relation = ?, phone = ?, changed_at = ?
       WHERE id = ?`,
      [...values, who.id],
    );
  } else {
    await shownStorage().execute(
      `INSERT INTO contact
         (name, relation, phone, changed_at, added_at, id, person_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [...values, at, randomHex(16), who.personId],
    );
  }
  await loadPeople();
}

export async function saveNote(
  who: { id: string } | { personId: string; section: string },
  note: { label: string; value: string },
) {
  const at = now();
  const values: Scalar[] = [note.label.trim(), note.value.trim(), at];
  if ('id' in who) {
    await shownStorage().execute(
      'UPDATE note SET label = ?, value = ?, changed_at = ? WHERE id = ?',
      [...values, who.id],
    );
  } else {
    await shownStorage().execute(
      `INSERT INTO note
         (label, value, changed_at, added_at, id, person_id, section)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [...values, at, randomHex(16), who.personId, who.section],
    );
  }
  await loadPeople();
}

/** Nothing readable of it stays, only that there was one. */
export async function removeContact(id: string) {
  const at = now();
  await shownStorage().execute(
    `UPDATE contact SET name = '', relation = NULL, phone = '',
       changed_at = ?, removed_at = ? WHERE id = ?`,
    [at, at, id],
  );
  await loadPeople();
}

export async function removeNote(id: string) {
  const at = now();
  await shownStorage().execute(
    `UPDATE note SET label = '', value = '', changed_at = ?, removed_at = ?
     WHERE id = ?`,
    [at, at, id],
  );
  await loadPeople();
}

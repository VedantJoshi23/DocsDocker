import type { Scalar, Transaction } from '@op-engineering/op-sqlite';
import { create } from 'zustand';
import { helperHere, shownStorage } from '../family/shown';
import { openedStorage } from '../lock/lockStore';
import { randomHex } from '../lock/random';
import { deleteForever } from '../sync/changes';
import type { Day } from './dates';

/** What the person has confirmed about a document. */
export interface Details {
  title: string;
  category: string;
  /** What the reader recognised, if anything. */
  kind: string | null;
  number: string | null;
  expiry: Day | null;
  /** Whose it is, or null for the owner of the vault. */
  personId: string | null;
}

export interface VaultDocument extends Details {
  id: string;
  addedAt: string;
  changedAt: string;
  archived: boolean;
  /** Where the newest file came from, if known. */
  cameFrom: string | null;
  /** When the newest file was added. */
  fileAddedAt: string;
  /** The account of the nominee who added it; null for the vault's owner. */
  helper: string | null;
  versions: number;
}

export interface NewFile {
  name: string | null;
  from: string | null;
  type: 'pdf' | 'picture';
  /** Empty unless the PDF is locked. */
  password: string;
  data: ArrayBuffer;
}

interface DocumentsState {
  /** Newest first, archived ones included; null until they have been read. */
  documents: VaultDocument[] | null;
}

export const useDocuments = create<DocumentsState>(() => ({ documents: null }));

export async function loadDocuments() {
  const storage = shownStorage();
  const { rows } = await storage.execute(
    `SELECT d.*, f.came_from, f.added_at AS file_added_at,
       (SELECT account FROM helped WHERE tbl = 'file' AND id = f.id) AS helper,
       (SELECT count(*) FROM file WHERE document_id = d.id) AS versions
     FROM document d JOIN file f ON f.id = (
       SELECT id FROM file WHERE document_id = d.id
       ORDER BY added_at DESC, rowid DESC LIMIT 1)
     ORDER BY d.added_at DESC, d.rowid DESC`,
  );
  // Another vault may have been opened meanwhile.
  if (storage !== shownStorage()) {
    return;
  }
  const text = (value: Scalar) => (value == null ? null : String(value));
  useDocuments.setState({
    documents: rows.map(row => ({
      id: String(row.id),
      title: String(row.title),
      category: String(row.category),
      kind: text(row.kind),
      number: text(row.number),
      expiry: text(row.expiry),
      personId: text(row.person_id),
      addedAt: String(row.added_at),
      changedAt: String(row.changed_at),
      archived: row.archived_at != null,
      cameFrom: text(row.came_from),
      fileAddedAt: String(row.file_added_at),
      helper: text(row.helper),
      versions: Number(row.versions),
    })),
  });
}

/** Nothing of the vault stays in memory once it is closed. */
export function clearDocuments() {
  useDocuments.setState({ documents: null });
}

const now = () => new Date().toISOString();

async function insertFile(
  tx: Pick<Transaction, 'execute'>,
  documentId: string,
  file: NewFile,
  at: string,
) {
  const id = randomHex(16);
  await tx.execute('INSERT INTO file VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id,
    documentId,
    at,
    file.from,
    file.name,
    file.type,
    file.password,
    file.data.byteLength,
    file.data,
  ]);
  const helper = helperHere();
  if (helper) {
    // The server says the same later on, under the same name for the change.
    await tx.execute(
      `INSERT INTO helped SELECT change, tbl, id, at, ? FROM sync_row
       WHERE tbl = 'file' AND id = ?`,
      [helper, id],
    );
  }
}

const detailValues = (d: Details): Scalar[] => [
  d.title.trim(),
  d.category,
  d.kind,
  d.number?.trim() || null,
  d.expiry,
  d.personId,
];

export async function addDocument(details: Details, file: NewFile) {
  const id = randomHex(16);
  const at = now();
  await shownStorage().transaction(async tx => {
    await tx.execute(
      `INSERT INTO document
         (id, title, category, kind, number, expiry, person_id, added_at,
          changed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, ...detailValues(details), at, at],
    );
    await insertFile(tx, id, file, at);
  });
  await loadDocuments();
  return id;
}

/** Changes the details and, if there is a new file, adds it as the newest version. */
export async function changeDocument(
  id: string,
  details: Details,
  file: NewFile | null = null,
) {
  const at = now();
  await shownStorage().transaction(async tx => {
    await tx.execute(
      `UPDATE document SET title = ?, category = ?, kind = ?, number = ?,
         expiry = ?, person_id = ?, changed_at = ? WHERE id = ?`,
      [...detailValues(details), at, id],
    );
    if (file) {
      await insertFile(tx, id, file, at);
    }
  });
  await loadDocuments();
}

/** Archiving only hides a document from the lists. */
export async function setArchived(id: string, archived: boolean) {
  const at = now();
  await shownStorage().execute(
    'UPDATE document SET archived_at = ?, changed_at = ? WHERE id = ?',
    [archived ? at : null, at, id],
  );
  await loadDocuments();
}

/** For ever, with every version, and on all phones. Only the owner is offered this. */
export const deleteDocument = (id: string) =>
  deleteForever(openedStorage(), id);

export interface StoredFile {
  name: string | null;
  password: string;
  data: ArrayBuffer;
}

/** The newest version, or the one with this file. */
export async function readFile(
  documentId: string,
  file: string | null = null,
): Promise<StoredFile> {
  const { rows } = await shownStorage().execute(
    `SELECT name, password, data FROM file
     WHERE document_id = ?1 AND id = coalesce(?2, id)
     ORDER BY added_at DESC, rowid DESC LIMIT 1`,
    [documentId, file],
  );
  if (rows.length === 0) {
    throw new Error('No such file');
  }
  const { name, password, data } = rows[0];
  return {
    name: name == null ? null : String(name),
    password: String(password),
    data: toArrayBuffer(data),
  };
}

export interface Version {
  /** The id of its file. */
  id: string;
  cameFrom: string | null;
  addedAt: string;
  /** As in VaultDocument. */
  helper: string | null;
}

/** Every file the document has had, the newest first. */
export async function readVersions(documentId: string): Promise<Version[]> {
  const { rows } = await shownStorage().execute(
    `SELECT f.id, f.came_from, f.added_at,
       (SELECT account FROM helped WHERE tbl = 'file' AND id = f.id) AS helper
     FROM file f WHERE f.document_id = ?
     ORDER BY f.added_at DESC, f.rowid DESC`,
    [documentId],
  );
  return rows.map(row => ({
    id: String(row.id),
    cameFrom: row.came_from == null ? null : String(row.came_from),
    addedAt: String(row.added_at),
    helper: row.helper == null ? null : String(row.helper),
  }));
}

function toArrayBuffer(value: Scalar): ArrayBuffer {
  if (value instanceof ArrayBuffer) {
    return value;
  }
  const view = value as Uint8Array<ArrayBuffer>;
  return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
}

/** The document that already holds exactly this file, if any. */
export async function findSameFile(
  data: ArrayBuffer,
): Promise<{ id: string; title: string } | null> {
  const { rows } = await shownStorage().execute(
    `SELECT d.id, d.title FROM file f JOIN document d ON d.id = f.document_id
     WHERE f.size = ? AND f.data = ? LIMIT 1`,
    [data.byteLength, data],
  );
  return rows.length > 0
    ? { id: String(rows[0].id), title: String(rows[0].title) }
    : null;
}

/** Every typed word must start a word of the title, number, category or name. */
export function searchDocuments(
  documents: VaultDocument[],
  query: string,
  placeOf: (doc: VaultDocument) => string,
): VaultDocument[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return documents.filter(doc => {
    const text = [doc.title, placeOf(doc), doc.number ?? '']
      .join(' ')
      .toLowerCase();
    return words.every(word => ` ${text}`.includes(` ${word}`));
  });
}

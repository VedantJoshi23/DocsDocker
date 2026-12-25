import type { Point } from '../map/geo';

export type VaultRoutes = {
  Home: undefined;
  /** All documents, those of one category, or the archived ones. */
  Documents: { category?: string; archived?: boolean } | undefined;
  Document: { id: string };
  /** Every file the document has had. */
  Versions: { id: string };
  /** The document itself, page by page: the newest version, or the older `file`. */
  Pages: { id: string; file?: string };
  Add: undefined;
  /** "Use this picture?" */
  Check: undefined;
  /** The backup file and the recovery words. */
  Backup: undefined;
  /** The account that keeps the person's phones the same. */
  Sync: undefined;
  /** Which voice speaks, and how fast. */
  Voice: undefined;
  /** What Oritra listens for where others are talking. */
  Hearing: undefined;
  /** Who may see this vault, and whose vaults this person may see. */
  Family: undefined;
  /** The QR code for relatives. */
  Code: undefined;
  /** What one relative may do. */
  Relative: { account: string };
  Emergency: undefined;
  /** "My information", or that of someone looked after. */
  Info: { person?: string } | undefined;
  /** The details for an emergency. Without `id` it adds the owner or, with `family`, someone else. */
  Person: { id?: string; family?: boolean };
  Contact: { id: string } | { personId: string };
  Note: { id: string } | { personId: string; section: string };
  /** Hospitals and other places around the phone. */
  Nearby: undefined;
  /** The same map, large. With `line` it shows the way to the one place. */
  Map: { places: string[]; line?: Point[] };
  /** The way to a place, step by step. */
  Route: { place: string };
  /** Spoken directions while driving there. */
  Go: { place: string };
  /** Adding a place to the map, or changing one that was added. */
  Place: { id?: string };
  /** `id` is the document being changed; `file` says that a new file comes with it. */
  Details: { id?: string; file: boolean };
};

export type ScreenName = keyof VaultRoutes;

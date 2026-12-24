export type VaultRoutes = {
  Home: undefined;
  /** All documents, those of one category, or the archived ones. */
  Documents: { category?: string; archived?: boolean } | undefined;
  Document: { id: string };
  /** The document itself, page by page. */
  Pages: { id: string };
  Add: undefined;
  /** "Use this picture?" */
  Check: undefined;
  /** The backup file and the recovery words. */
  Backup: undefined;
  Emergency: undefined;
  /** "My information" */
  Info: undefined;
  /** The details for an emergency. Without `id` they are the owner's first. */
  Person: { id?: string };
  Contact: { id: string } | { personId: string };
  Note: { id: string } | { personId: string; section: string };
  /** `id` is the document being changed; `file` says that a new file comes with it. */
  Details: { id?: string; file: boolean };
};

export type ScreenName = keyof VaultRoutes;

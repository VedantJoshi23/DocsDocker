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
  /** `id` is the document being changed; `file` says that a new file comes with it. */
  /** The backup file and the recovery words. */
  Backup: undefined;
  Details: { id?: string; file: boolean };
};

export type ScreenName = keyof VaultRoutes;

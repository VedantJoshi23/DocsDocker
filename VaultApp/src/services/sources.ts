import type { SourceKey } from '../data/types';

export interface DocumentSource {
  /** Asks for consent and connects. Rejects if refused or unavailable. */
  link(): Promise<void>;
  unlink(): Promise<void>;
}

const stub = (): DocumentSource => ({
  async link() {},
  async unlink() {},
});

/**
 * STUBS: nothing is contacted and no documents are fetched.
 * - digilocker: OAuth, then pull the issued documents
 * - drive: Google OAuth, then list scans in /Documents
 * - parivahan: RC, DL and PUC, reached through DigiLocker
 */
export const documentSources: Record<SourceKey, DocumentSource> = {
  digilocker: stub(),
  drive: stub(),
  parivahan: stub(),
};

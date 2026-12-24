import { create } from 'zustand';
import { openBeside, openedStorage } from '../lock/lockStore';
import { readAccount, readIdentity } from '../sync/exchange';
import { clearDocuments, loadDocuments } from '../vault/documents';
import { say } from '../vault/message';
import { openFromHome } from '../vault/navigate';
import { clearPeople, loadPeople } from '../vault/people';
import { codeOf } from './code';
import { readRelatives, type Relative } from './relatives';
import { firstName, setShown, useShown, type FamilyVault } from './shown';

interface FamilyState {
  /** Who may see this person's vault. */
  relatives: Relative[];
  /** Whose vaults this person may see. */
  vaults: FamilyVault[];
}

const nothing: FamilyState = { relatives: [], vaults: [] };

export const useFamily = create<FamilyState>(() => nothing);

async function show(vault: FamilyVault | null) {
  const storage = vault
    ? await openBeside({ name: vault.file, key: vault.key })
    : null;
  const me = vault && (await readAccount(openedStorage()));
  // Nothing of one vault may be seen under the name of another.
  clearDocuments();
  clearPeople();
  setShown(vault, storage, me?.id);
  openFromHome();
  await Promise.all([loadDocuments(), loadPeople()]);
}

const failed = () => say('That vault could not be opened. Please try again.');

export const showVault = (vault: FamilyVault) => show(vault).catch(failed);

export const showMine = () =>
  useShown.getState().vault ? show(null).catch(failed) : Promise.resolve();

export async function loadFamily() {
  const storage = openedStorage();
  const relatives = await readRelatives(storage);
  const { rows } = await storage.execute(
    'SELECT * FROM family_vault ORDER BY name',
  );
  const vaults = rows.map(
    (row): FamilyVault => ({
      account: String(row.account),
      share: String(row.share),
      name: String(row.name),
      nominee: row.nominee === 1,
      file: String(row.file),
      key: String(row.key),
    }),
  );
  useFamily.setState({ relatives, vaults });
  const { vault } = useShown.getState();
  if (vault && !vaults.some(v => v.share === vault.share)) {
    await showMine();
    if (vaults.some(v => v.account === vault.account)) {
      say(
        `${firstName(vault.name)} changed what you may do. Open it once more.`,
      );
    }
  }
}

export function clearFamily() {
  setShown(null, null);
  useFamily.setState(nothing);
}

/** What this person's QR code says. Null without an account or a name. */
export async function myCode(): Promise<string | null> {
  const storage = openedStorage();
  const account = await readAccount(storage);
  const me = account && (await readIdentity(storage, account.id));
  const { rows } = await storage.execute(
    'SELECT name FROM person WHERE is_owner = 1',
  );
  return me && rows.length > 0
    ? codeOf(me, account.id, String(rows[0].name))
    : null;
}

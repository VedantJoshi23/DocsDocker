import { create } from 'zustand';
import { openedStorage } from '../lock/lockStore';
import files from '../native/NativeVaultFiles';
import { writeBackup } from '../storage/backup';
import { newWords } from '../storage/words';

interface BackupState {
  /** The recovery words, once they have been made. */
  words: string | null;
  /** The person has shown that the words are on paper. */
  written: boolean;
  /** When the newest backup file was saved. */
  at: string | null;
  loaded: boolean;
}

const nothing: BackupState = {
  words: null,
  written: false,
  at: null,
  loaded: false,
};

export const useBackup = create<BackupState>(() => nothing);

/** Saved while the vault was closed, so not yet written down in it. */
let savedMeanwhile: string | null = null;

type Setting = 'recovery_words' | 'words_written' | 'backup_at';

async function keep(name: Setting, value: string) {
  await openedStorage().execute(
    `INSERT INTO setting VALUES (?, ?)
     ON CONFLICT (name) DO UPDATE SET value = excluded.value`,
    [name, value],
  );
}

export async function loadBackup() {
  if (savedMeanwhile) {
    await keep('backup_at', savedMeanwhile);
    savedMeanwhile = null;
  }
  const { rows } = await openedStorage().execute('SELECT * FROM setting');
  const value = (name: Setting) => {
    const row = rows.find(r => r.name === name);
    return row ? String(row.value) : null;
  };
  useBackup.setState({
    words: value('recovery_words'),
    written: value('words_written') !== null,
    at: value('backup_at'),
    loaded: true,
  });
}

export const clearBackup = () => useBackup.setState(nothing);

/** The same words for every backup of this vault: one paper to keep. */
export async function makeWords() {
  if (useBackup.getState().words === null) {
    const words = newWords();
    await keep('recovery_words', words);
    useBackup.setState({ words });
  }
}

export async function wordsAreWritten() {
  await keep('words_written', 'yes');
  useBackup.setState({ written: true });
}

/** True once the file is in place; false if the person backed out. */
export async function saveBackup(): Promise<boolean> {
  const { words } = useBackup.getState();
  if (!words || !files) {
    throw new Error('No recovery words yet');
  }
  const at = new Date().toISOString();
  files.dropBackups();
  try {
    await writeBackup(openedStorage(), words);
    const saved = await files.saveBackup(
      `Oritra backup ${at.slice(0, 10)}.vault`,
    );
    if (saved) {
      try {
        await keep('backup_at', at);
        useBackup.setState({ at });
      } catch {
        // Choosing the place took so long that the vault has closed.
        savedMeanwhile = at;
      }
    }
    return saved;
  } finally {
    files.dropBackups();
  }
}

import { create } from 'zustand';
import files, { type Page } from '../native/NativeVaultFiles';
import type { NewFile } from './documents';

/** A file on its way in: shared from another app, or picked. */
type Stage =
  | { stage: 'none' }
  | { stage: 'loading' }
  /** A PDF with a password. `wrong` once one has been tried. */
  | { stage: 'locked'; file: Loaded; wrong: boolean }
  | { stage: 'ready'; file: NewFile; page: Page }
  | { stage: 'failed'; message: string };

type Loaded = Omit<NewFile, 'type' | 'password'>;

interface ArrivalState {
  current: Stage;
  /** The document that the next file is a new version of. */
  replaces: string | null;
}

export const useArrival = create<ArrivalState>(() => ({
  current: { stage: 'none' },
  replaces: null,
}));

export const setReplaces = (replaces: string | null) =>
  useArrival.setState({ replaces });

const show = (current: Stage) => useArrival.setState({ current });

const PREVIEW_WIDTH = 1200;

const failures: Record<string, string> = {
  too_big:
    'This file is larger than 20 MB, which is more than Oritra can take.',
  unreadable:
    'Oritra could not open this file. It takes PDFs and pictures. Try sharing it again.',
  nothing_to_pick_with: 'This phone has no app for choosing files.',
};

export const codeOf = (error: unknown) =>
  (error as { code?: string } | null)?.code ?? 'unreadable';

const messageFor = (code: string) => failures[code] ?? failures.unreadable;

/** Only the newest file counts: one that arrives meanwhile takes its place. */
let turn = 0;

async function look(file: Loaded, password: string, mine: number) {
  let next: Stage;
  try {
    const page = await files!.page(file.data, password, 0, PREVIEW_WIDTH);
    const type = page.type === 'pdf' ? 'pdf' : 'picture';
    next = { stage: 'ready', file: { ...file, type, password }, page };
  } catch (error) {
    const code = codeOf(error);
    next =
      code === 'locked'
        ? { stage: 'locked', file, wrong: password !== '' }
        : { stage: 'failed', message: messageFor(code) };
  }
  if (mine === turn) {
    show(next);
  }
}

/** Loads the waiting file, if there is one. */
export async function loadArrival() {
  if (!files) {
    return;
  }
  const mine = ++turn;
  show({ stage: 'loading' });
  try {
    const arrived = await files.fetch();
    if (mine !== turn) {
      return;
    }
    if (!arrived) {
      show({ stage: 'none' });
      setReplaces(null);
      return;
    }
    const { name, from } = arrived;
    await look({ name, from, data: files.fetched() }, '', mine);
  } catch (error) {
    if (mine === turn) {
      show({ stage: 'failed', message: messageFor(codeOf(error)) });
    }
  }
}

export async function tryPassword(password: string) {
  const { current } = useArrival.getState();
  if (current.stage === 'locked') {
    await look(current.file, password, ++turn);
  }
}

/** Resolves once the phone's picker is open, with what went wrong otherwise. */
export async function pick(what: 'photo' | 'file'): Promise<string | null> {
  try {
    await files?.pick(what);
    return null;
  } catch (error) {
    return messageFor(codeOf(error));
  }
}

/** It was saved or turned down. */
export function forgetArrival() {
  clearArrival();
  setReplaces(null);
  files?.forget();
}

/** Out of this app's memory, but still waiting to be loaded again. */
export function clearArrival() {
  turn++;
  show({ stage: 'none' });
}

export function onArrival(listener: () => void): () => void {
  const subscription = files?.onArrived(listener);
  return () => subscription?.remove();
}

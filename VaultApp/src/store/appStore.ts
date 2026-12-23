import { create } from 'zustand';
import type { SourceKey } from '../data/types';
import { ALL_PLACES, defaultPrefs } from '../data/vault';

interface AppState {
  /** Transient action message, shown in the current screen's meta line. */
  toast: string | null;
  /** Home's search text; survives opening a result and coming back. */
  search: string;
  linked: Record<SourceKey, boolean>;
  /** Nearby place type, or ALL. */
  nearFilter: string;
  /** Offline-copy line for documents saved this session, by document id. */
  savedOffline: Record<string, string>;
  prefs: { alwaysShowNumbers: boolean; readbackMs: number };
}

export const useAppStore = create<AppState>(() => ({
  toast: null,
  search: '',
  linked: { digilocker: false, drive: false, parivahan: false },
  nearFilter: ALL_PLACES,
  savedOffline: {},
  prefs: {
    alwaysShowNumbers: defaultPrefs.alwaysShowNumbers,
    readbackMs: defaultPrefs.readbackMs,
  },
}));

export function setSearch(search: string) {
  useAppStore.setState({ search });
}

export function setLinked(source: SourceKey, linked: boolean) {
  useAppStore.setState(s => ({ linked: { ...s.linked, [source]: linked } }));
}

export function setNearFilter(nearFilter: string) {
  useAppStore.setState({ nearFilter });
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** STUB: stores no file, so the seed's "Saved 12 Aug" form is marked as a demo. */
export function saveOffline(docId: string) {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const line = `Saved ${day} ${MONTHS[now.getMonth()]} (demo)`;
  useAppStore.setState(s => ({
    savedOffline: { ...s.savedOffline, [docId]: line },
  }));
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function showToast(message: string) {
  clearTimeout(toastTimer);
  useAppStore.setState({ toast: message });
  toastTimer = setTimeout(
    () => useAppStore.setState({ toast: null }),
    defaultPrefs.toastMs,
  );
}

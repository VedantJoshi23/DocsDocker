import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SourceKey } from '../data/types';
import { useAppStore } from './appStore';

const KEY = 'linkedSources';

/** Brings back what was linked before the app was closed. */
export async function loadLinkedSources(): Promise<void> {
  try {
    const saved: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '');
    if (Array.isArray(saved)) {
      useAppStore.setState(({ linked }) => ({
        linked: Object.fromEntries(
          Object.keys(linked).map(key => [key, saved.includes(key)]),
        ) as Record<SourceKey, boolean>,
      }));
    }
  } catch {
    // Nothing saved yet, or unreadable: they show as not linked.
  }
}

/** Only the names of the linked sources are kept, never a sign-in. */
export async function rememberLinkedSources(): Promise<void> {
  const { linked } = useAppStore.getState();
  const keys = (Object.keys(linked) as SourceKey[]).filter(k => linked[k]);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(keys));
  } catch {
    // The link still holds until the app is closed.
  }
}

import { PermissionsAndroid, Platform } from 'react-native';
import { useShown } from '../family/shown';
import reminders from '../native/NativeVaultReminders';
import { today } from './dates';
import { useDocuments, type VaultDocument } from './documents';

/** Keeps the phone's reminders in step with the documents. */
export function keepReminders(): () => void {
  let last: string | null = null;
  const update = (documents: VaultDocument[] | null) => {
    if (documents === null || useShown.getState().vault !== null) {
      return; // Closed, or not the own ones: the reminders stay as they are.
    }
    const now = today();
    const dates = documents
      .filter(doc => !doc.archived && doc.expiry !== null && doc.expiry >= now)
      .map(doc => doc.expiry!)
      .sort();
    if (dates.join() !== last) {
      last = dates.join();
      reminders?.set(dates);
    }
  };
  update(useDocuments.getState().documents);
  return useDocuments.subscribe(({ documents }) => update(documents));
}

export const remindersAllowed = () => reminders?.allowed() ?? false;

/**
 * Asked when it first makes sense: a document with an expiry date was saved, or the vault came
 * to this phone from a backup or another phone.
 */
export async function askForReminders() {
  if (Platform.OS === 'ios') {
    await reminders?.ask();
  } else if (Number(Platform.Version) >= 33) {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }
}

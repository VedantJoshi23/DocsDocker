import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'setupFinished';

/** If storage cannot be read, showing setup again is the safe answer. */
export async function isSetupFinished(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === 'yes';
  } catch {
    return false;
  }
}

export async function rememberSetupFinished(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, 'yes');
  } catch {
    // Not worth blocking on: setup is simply shown again next time.
  }
}

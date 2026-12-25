import { PermissionsAndroid, Platform } from 'react-native';
import type { SpeechEngine } from '../number-access';
import NativeVaultSpeech, { type Voices } from './NativeVaultSpeech';

const LOCALE = 'en-IN';

let session = 0;
let unsubscribe = () => {};

export const speechEngine: SpeechEngine = {
  async requestPermission() {
    if (Platform.OS === 'android') {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
    return NativeVaultSpeech?.requestPermission() ?? true;
  },

  async start(phrases, listener) {
    unsubscribe();
    if (!NativeVaultSpeech) {
      throw new Error('Speech is not available');
    }
    const current = ++session;
    const heard = NativeVaultSpeech.onHeard(event => {
      if (event.session === current) {
        listener.onHeard(event.text, event.isFinal, event.others);
      }
    });
    const ended = NativeVaultSpeech.onEnded(event => {
      if (event.session === current) {
        listener.onEnded(event.reason === 'silence' ? 'silence' : 'error');
      }
    });
    unsubscribe = () => {
      heard.remove();
      ended.remove();
    };
    await NativeVaultSpeech.startListening(current, LOCALE, phrases);
  },

  stop() {
    unsubscribe();
    unsubscribe = () => {};
    NativeVaultSpeech?.stopListening();
  },

  speak(text) {
    return NativeVaultSpeech?.speak(text, LOCALE) ?? null;
  },

  stopSpeaking() {
    NativeVaultSpeech?.stopSpeaking();
  },
};

/** The voices Oritra can speak with, and the one it uses. */
export const readVoices = async (): Promise<Voices> =>
  (await NativeVaultSpeech?.voices(LOCALE)) ?? {
    names: [],
    chosen: '',
    rate: 1,
  };

export const chooseVoice = (name: string, rate: number) =>
  NativeVaultSpeech?.chooseVoice(name, rate);

/** Opens the phone's page for downloading voices. */
export async function downloadVoices() {
  if (!NativeVaultSpeech) {
    throw new Error('Speech is not available');
  }
  await NativeVaultSpeech.downloadVoices();
}

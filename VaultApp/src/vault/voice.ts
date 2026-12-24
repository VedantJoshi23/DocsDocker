import { AppState } from 'react-native';
import { speechEngine } from '../native/speechEngine';
import { connectVoice, createNumberAccess } from '../number-access';
import { showEmergency, useLock } from '../lock/lockStore';
import { goBack } from './navigate';
import { openEmergency, tabCommands } from './tabs';

const READBACK_MS = 1900;

/** Voice and numbers for the open vault, and for emergencies while it is closed. */
export const numberAccess = createNumberAccess({
  onBack: () =>
    useLock.getState().status === 'open' ? goBack() : showEmergency(false),
  onEmergency: openEmergency,
  globalCommands: tabCommands,
  getReadbackMs: () => READBACK_MS,
});

connectVoice(numberAccess, speechEngine);

// Never listen behind another app.
AppState.addEventListener('change', state => {
  if (state === 'background' || state === 'active') {
    numberAccess.setPaused(state === 'background');
  }
});

/** Longer than any direction takes to say. */
const SAID_LIMIT_MS = 15_000;

/**
 * Says something that is not an answer, such as "turn left". Vault stops
 * listening meanwhile, so that it does not hear itself. Returns false if a
 * question is open: that must not be talked over.
 */
export function sayAloud(text: string): boolean {
  const { pending, paused } = numberAccess.store.getState();
  if (pending || paused) {
    return false;
  }
  numberAccess.setPaused(true);
  const listenAgain = () => {
    if (AppState.currentState !== 'background') {
      numberAccess.setPaused(false);
    }
  };
  const limit = new Promise<void>(resolve => {
    setTimeout(() => resolve(), SAID_LIMIT_MS);
  });
  Promise.race([speechEngine.speak(text), limit]).then(
    listenAgain,
    listenAgain,
  );
  return true;
}

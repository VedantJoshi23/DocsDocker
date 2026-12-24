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

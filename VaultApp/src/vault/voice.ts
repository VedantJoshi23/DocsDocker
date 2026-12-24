import { AppState } from 'react-native';
import { speechEngine } from '../native/speechEngine';
import { connectVoice, createNumberAccess } from '../number-access';
import { goBack } from './navigate';
import { tabCommands } from './tabs';

const READBACK_MS = 1900;

/** Voice and numbers for the open vault. */
export const numberAccess = createNumberAccess({
  onBack: goBack,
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

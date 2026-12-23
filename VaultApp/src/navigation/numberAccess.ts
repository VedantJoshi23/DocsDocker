import { AppState } from 'react-native';
import { speechEngine } from '../native/speechEngine';
import { connectVoice, createNumberAccess } from '../number-access';
import { useAppStore } from '../store/appStore';
import { goBack, open } from './navigate';
import { tabCommands } from './tabs';

/** The app's single number-access controller, wired to navigation and prefs. */
export const numberAccess = createNumberAccess({
  onBack: goBack,
  onEmergency: () => open({ name: 'Emergency' }),
  globalCommands: tabCommands,
  getReadbackMs: () => useAppStore.getState().prefs.readbackMs,
});

connectVoice(numberAccess, speechEngine);

// Never listen behind another app. iOS also reports "inactive", for example
// under a permission prompt, which is not a reason to stop.
AppState.addEventListener('change', state => {
  if (state === 'background' || state === 'active') {
    numberAccess.setPaused(state === 'background');
  }
});

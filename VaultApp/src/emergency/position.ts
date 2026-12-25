import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native';
import { create } from 'zustand';
import help, { type Fix } from '../native/NativeVaultHelp';

interface PositionState {
  state: 'allowed' | 'notAllowed' | 'off';
  /** The best one so far, with the time it was measured. */
  fix: Fix | null;
}

export const usePosition = create<PositionState>(() => ({
  state: 'allowed',
  fix: null,
}));

const look = () =>
  usePosition.setState({
    state: (help?.positionState() ?? 'off') as PositionState['state'],
  });

let watchers = 0;

/** Follows the phone's position until the returned function is called. */
export function watchPosition(): () => void {
  watchers++;
  look();
  help?.startPosition();
  const fixes = help?.onPosition(fix =>
    usePosition.setState({ state: 'allowed', fix }),
  );
  // Location may have been switched on in the settings.
  const front = AppState.addEventListener('change', now => {
    if (now === 'active') {
      look();
    }
  });
  return () => {
    fixes?.remove();
    front.remove();
    watchers--;
    if (watchers === 0) {
      help?.stopPosition();
    }
  };
}

/** Shows the phone's question. False if the person has turned it down. */
export async function askForPosition(): Promise<boolean> {
  const allowed =
    Platform.OS === 'ios'
      ? (await help?.askPosition()) ?? false
      : await askAndroid();
  look();
  if (watchers > 0) {
    help?.startPosition();
  }
  return allowed;
}

async function askAndroid(): Promise<boolean> {
  const { ACCESS_FINE_LOCATION: exact, ACCESS_COARSE_LOCATION: rough } =
    PermissionsAndroid.PERMISSIONS;
  const answers = await PermissionsAndroid.requestMultiple([exact, rough]);
  return [answers[exact], answers[rough]].includes('granted');
}

/** The way out of whichever problem keeps the position away. */
export async function allowPosition() {
  if (usePosition.getState().state === 'off') {
    await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(
      () => Linking.openSettings(),
    );
  } else if (!(await askForPosition())) {
    // Android stops asking after two refusals, and an iPhone after one.
    await Linking.openSettings();
  }
}

/** Waits a moment for the first position, but never long: help comes first. */
export function positionSoon(limitMs: number): Promise<Fix | null> {
  const { state, fix } = usePosition.getState();
  if (fix || state !== 'allowed') {
    return Promise.resolve(fix);
  }
  return new Promise(resolve => {
    const finish = () => {
      clearTimeout(timer);
      stop();
      resolve(usePosition.getState().fix);
    };
    const timer = setTimeout(finish, limitMs);
    const stop = usePosition.subscribe(now => {
      if (now.fix || now.state !== 'allowed') {
        finish();
      }
    });
  });
}

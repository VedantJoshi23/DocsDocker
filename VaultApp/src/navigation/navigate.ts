import {
  CommonActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { Keyboard } from 'react-native';
import { setSearch } from '../store/appStore';
import { stackFor, type Destination, type RootStackParamList } from './routes';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function open(destination: Destination) {
  if (!navigationRef.isReady()) {
    return;
  }
  Keyboard.dismiss();
  if (destination.name === 'Home') {
    setSearch('');
  }
  const current = navigationRef.getRootState()?.routes ?? [];
  const routes = stackFor(destination).map((next, i) => {
    // Reuse the key of an unchanged screen so it keeps its scroll position.
    const existing = current[i];
    const unchanged =
      existing?.name === next.name &&
      JSON.stringify(existing.params) === JSON.stringify(next.params);
    return unchanged ? { ...next, key: existing.key } : next;
  });
  navigationRef.dispatch(
    CommonActions.reset({ index: routes.length - 1, routes }),
  );
}

/** On Home there is nowhere to go, so back clears an active search. */
export function goBack() {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  } else {
    setSearch('');
  }
}

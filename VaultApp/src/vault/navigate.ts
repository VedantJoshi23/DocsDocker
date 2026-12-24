import {
  CommonActions,
  StackActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { Keyboard } from 'react-native';
import type { VaultRoutes } from './routes';

export const navigation = createNavigationContainerRef<VaultRoutes>();

type Step = {
  [Name in keyof VaultRoutes]: { name: Name; params?: VaultRoutes[Name] };
}[keyof VaultRoutes];

/** Opens a screen on top of this one, so that back returns here. */
export function open(step: Step) {
  if (!navigation.isReady()) {
    return;
  }
  const { name, params = {} } = navigation.getCurrentRoute() ?? {};
  // A double press must not open the same screen twice.
  if (
    name !== step.name ||
    JSON.stringify(params) !== JSON.stringify(step.params ?? {})
  ) {
    Keyboard.dismiss();
    navigation.dispatch(StackActions.push(step.name, step.params));
  }
}

/** Starts again from Home, for tabs and when a task is finished. */
export function openFromHome(...steps: Step[]) {
  if (navigation.isReady()) {
    Keyboard.dismiss();
    const routes: Step[] = [{ name: 'Home' }, ...steps];
    navigation.dispatch(
      CommonActions.reset({ index: routes.length - 1, routes }),
    );
  }
}

/** Shows the arriving file, over whatever was being done. */
export function openCheck() {
  if (!navigation.isReady()) {
    return;
  }
  // Kept if it is there already: leaving that screen turns the file down.
  if (navigation.getRootState()?.routes?.some(r => r.name === 'Check')) {
    Keyboard.dismiss();
    navigation.dispatch(StackActions.popTo('Check'));
  } else {
    openFromHome({ name: 'Check' });
  }
}

export function goBack() {
  if (navigation.isReady() && navigation.canGoBack()) {
    Keyboard.dismiss();
    navigation.goBack();
  }
}

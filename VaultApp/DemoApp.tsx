import { NavigationContainer } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomChrome } from './src/components/BottomChrome';
import { Splash } from './src/components/Splash';
import { navigationRef, open } from './src/navigation/navigate';
import { numberAccess } from './src/navigation/numberAccess';
import { RootNavigator } from './src/navigation/RootNavigator';
import type { RootStackParamList } from './src/navigation/routes';
import { TABS } from './src/navigation/tabs';
import { NumberAccessProvider } from './src/number-access';
import { useAppStore } from './src/store/appStore';
import { loadLinkedSources } from './src/store/linkedSources';
import { isSetupFinished } from './src/store/setup';
import { colors } from './src/theme';

type ScreenName = keyof RootStackParamList;

/**
 * The demo, on sample data. It is not started any more (index.js starts App.tsx)
 * and is kept so that its screens stay tested until each one becomes real.
 */
function DemoApp() {
  // null until we know whether setup has already been done on this phone.
  const [initialScreen, setInitialScreen] = useState<
    'Onboarding' | 'Home' | null
  >(null);
  const [current, setCurrent] = useState<ScreenName | null>(null);
  const [splash, setSplash] = useState<
    'loading' | 'covering' | 'ready' | 'done'
  >('loading');
  const screen = current ?? initialScreen;
  const toast = useAppStore(s => s.toast);
  const alwaysShowNumbers = useAppStore(s => s.prefs.alwaysShowNumbers);

  useEffect(() => {
    Promise.all([isSetupFinished(), loadLinkedSources()]).then(([done]) =>
      setInitialScreen(done ? 'Home' : 'Onboarding'),
    );
  }, []);

  return (
    <View style={styles.root}>
      {splash !== 'loading' && initialScreen !== null && screen !== null && (
        <SafeAreaProvider>
          <NumberAccessProvider
            access={numberAccess}
            alwaysShowNumbers={alwaysShowNumbers}
          >
            <View style={styles.app}>
              <View style={styles.screens}>
                <NavigationContainer
                  ref={navigationRef}
                  onReady={() => setSplash('ready')}
                  onStateChange={() => {
                    numberAccess.screenChanged();
                    setCurrent(navigationRef.getCurrentRoute()?.name ?? null);
                  }}
                >
                  <RootNavigator initialScreen={initialScreen} />
                </NavigationContainer>
              </View>
              {screen !== 'Onboarding' && (
                <BottomChrome
                  toast={toast}
                  tabs={TABS.map(tab => ({
                    label: tab.label,
                    icon: tab.icon,
                    active: tab.screens.includes(screen),
                    onPress: () => open(tab.to),
                  }))}
                />
              )}
            </View>
          </NumberAccessProvider>
        </SafeAreaProvider>
      )}
      {splash !== 'done' && (
        <Splash
          onCovered={() => setSplash('covering')}
          ready={splash === 'ready'}
          onDone={() => setSplash('done')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // See-through: the system launch screen is behind until the splash covers it.
  root: { flex: 1 },
  app: { flex: 1, backgroundColor: colors.bg },
  screens: { flex: 1 },
});

export default DemoApp;

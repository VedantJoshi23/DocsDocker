import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Splash } from './src/components/Splash';
import {
  checkLock,
  openVault,
  useLock,
  watchForLeaving,
} from './src/lock/lockStore';
import { LockScreen } from './src/screens/lock/LockScreen';
import { StartScreen } from './src/screens/start/StartScreen';
import { colors } from './src/theme';

function App() {
  const { status, away } = useLock();
  const [splash, setSplash] = useState<'loading' | 'covering' | 'done'>(
    'loading',
  );

  useEffect(() => {
    checkLock();
    return watchForLeaving();
  }, []);

  const ready = splash !== 'loading' && status !== 'checking';
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      {ready && (
        <SafeAreaProvider>
          <View style={styles.app}>
            {status === 'open' ? (
              <StartScreen />
            ) : (
              <LockScreen status={status} />
            )}
            {status === 'open' && away && (
              <View testID="cover" style={styles.cover} />
            )}
          </View>
        </SafeAreaProvider>
      )}
      {splash !== 'done' && (
        <Splash
          onCovered={() => setSplash('covering')}
          ready={ready}
          onDone={() => {
            setSplash('done');
            // Asks once by itself; after backing out, the button asks again.
            if (status === 'closed') {
              openVault();
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // See-through: the system launch screen is behind until the splash covers it.
  root: { flex: 1 },
  app: { flex: 1, backgroundColor: colors.bg },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.accent900 },
});

export default App;

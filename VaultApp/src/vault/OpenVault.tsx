import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmergencyScreen } from '../emergency/EmergencyScreen';
import { clearFamily, loadFamily, showMine } from '../family/family';
import { CodeScreen } from '../family/screens/CodeScreen';
import { FamilyScreen } from '../family/screens/FamilyScreen';
import { RelativeScreen } from '../family/screens/RelativeScreen';
import { mayChange, useShown } from '../family/shown';
import { showEmergency } from '../lock/lockStore';
import { NumberAccessProvider } from '../number-access';
import { hasServer } from '../sync/server';
import { keepSyncing, useSync } from '../sync/sync';
import { colors } from '../theme';
import { clearArrival, loadArrival, onArrival, useArrival } from './arrival';
import { clearBackup, loadBackup } from './backup';
import { clearDocuments, loadDocuments, useDocuments } from './documents';
import { clearMessage, say, useMessage } from './message';
import { navigation, openCheck } from './navigate';
import { clearPeople, loadPeople } from './people';
import { clearPlaces, loadPlaces } from './places';
import { keepReminders } from './reminders';
import type { ScreenName, VaultRoutes } from './routes';
import { AddScreen } from './screens/AddScreen';
import { BackupScreen } from './screens/BackupScreen';
import { CheckScreen } from './screens/CheckScreen';
import { ContactScreen } from './screens/ContactScreen';
import { DetailsScreen } from './screens/DetailsScreen';
import { DocumentScreen } from './screens/DocumentScreen';
import { DocumentsScreen } from './screens/DocumentsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { GoScreen } from './screens/GoScreen';
import { InfoScreen } from './screens/InfoScreen';
import { MapScreen } from './screens/MapScreen';
import { LoggedOutScreen } from './screens/LoggedOutScreen';
import { NearbyScreen } from './screens/NearbyScreen';
import { NoteScreen } from './screens/NoteScreen';
import { PagesScreen } from './screens/PagesScreen';
import { VersionsScreen } from './screens/VersionsScreen';
import { PersonScreen } from './screens/PersonScreen';
import { PlaceScreen } from './screens/PlaceScreen';
import { RouteScreen } from './screens/RouteScreen';
import { SyncScreen } from './screens/SyncScreen';
import { HearingScreen } from './screens/HearingScreen';
import { VoiceScreen } from './screens/VoiceScreen';
import { VaultChrome } from './VaultChrome';
import { numberAccess } from './voice';

const Stack = createNativeStackNavigator<VaultRoutes>();

/** A file arrived while the vault is open: it goes first. */
async function takeArrival() {
  // It cannot go into a vault that may only be looked at.
  if (!mayChange(useShown.getState().vault)) {
    await showMine();
  }
  loadArrival();
  openCheck();
}

/** One may also have arrived while the vault was closed. */
async function takeWaiting() {
  await loadArrival();
  if (useArrival.getState().current.stage !== 'none') {
    openCheck();
  }
}

/** Everything behind the lock. It is taken down when the vault closes. */
export function OpenVault() {
  const [screen, setScreen] = useState<ScreenName>('Home');
  const loaded = useDocuments(s => s.documents !== null);
  const message = useMessage(s => s.message);
  const known = useSync(s => s.loaded) || !hasServer;
  const loggedOut = useSync(s => s.loggedOut);

  useEffect(() => {
    Promise.all([
      loadDocuments(),
      loadBackup(),
      loadPeople(),
      loadPlaces(),
      loadFamily(),
    ]).catch(() => say('Your vault could not be read.'));
    const stop = onArrival(takeArrival);
    const stopReminders = keepReminders();
    const stopSyncing = keepSyncing();
    return () => {
      stop();
      stopReminders();
      stopSyncing();
      numberAccess.close();
      clearMessage();
      clearArrival();
      clearDocuments();
      clearBackup();
      clearPeople();
      clearPlaces();
      clearFamily();
    };
  }, []);

  if (!known || loggedOut) {
    return known ? <LoggedOutScreen /> : <View style={styles.app} />;
  }
  return (
    <NumberAccessProvider access={numberAccess} alwaysShowNumbers={false}>
      <View style={styles.app}>
        <View style={styles.screens}>
          <NavigationContainer
            ref={navigation}
            onReady={takeWaiting}
            onStateChange={() => {
              numberAccess.screenChanged();
              const name = navigation.getCurrentRoute()?.name ?? 'Home';
              setScreen(name);
              showEmergency(name === 'Emergency');
            }}
          >
            <Stack.Navigator
              screenOptions={{ headerShown: false, statusBarStyle: 'dark' }}
            >
              <Stack.Screen
                name="Home"
                component={HomeScreen}
                options={{ statusBarStyle: 'light' }}
              />
              <Stack.Screen name="Documents" component={DocumentsScreen} />
              <Stack.Screen name="Document" component={DocumentScreen} />
              <Stack.Screen name="Versions" component={VersionsScreen} />
              <Stack.Screen name="Pages" component={PagesScreen} />
              <Stack.Screen name="Add" component={AddScreen} />
              <Stack.Screen name="Check" component={CheckScreen} />
              <Stack.Screen name="Details" component={DetailsScreen} />
              <Stack.Screen name="Backup" component={BackupScreen} />
              <Stack.Screen name="Sync" component={SyncScreen} />
              <Stack.Screen name="Voice" component={VoiceScreen} />
              <Stack.Screen name="Hearing" component={HearingScreen} />
              <Stack.Screen name="Family" component={FamilyScreen} />
              <Stack.Screen name="Code" component={CodeScreen} />
              <Stack.Screen name="Relative" component={RelativeScreen} />
              <Stack.Screen name="Info" component={InfoScreen} />
              <Stack.Screen name="Person" component={PersonScreen} />
              <Stack.Screen name="Contact" component={ContactScreen} />
              <Stack.Screen name="Note" component={NoteScreen} />
              <Stack.Screen name="Nearby" component={NearbyScreen} />
              <Stack.Screen name="Map" component={MapScreen} />
              <Stack.Screen name="Route" component={RouteScreen} />
              <Stack.Screen
                name="Go"
                component={GoScreen}
                options={{ statusBarStyle: 'light' }}
              />
              <Stack.Screen name="Place" component={PlaceScreen} />
              <Stack.Screen
                name="Emergency"
                component={EmergencyScreen}
                options={{ statusBarStyle: 'light' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </View>
        {loaded && <VaultChrome screen={screen} toast={message} />}
      </View>
    </NumberAccessProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  screens: { flex: 1 },
});

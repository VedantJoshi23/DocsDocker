import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { showEmergency } from '../lock/lockStore';
import { NumberAccessProvider } from '../number-access';
import { colors } from '../theme';
import { clearMessage, useMessage } from '../vault/message';
import { VaultChrome } from '../vault/VaultChrome';
import { numberAccess } from '../vault/voice';
import { EmergencyScreen } from './EmergencyScreen';

const Stack = createNativeStackNavigator<{ Emergency: undefined }>();

/** The emergency screen in front of a closed vault. Voice and numbers work here too. */
export function ClosedEmergency() {
  const message = useMessage(s => s.message);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      showEmergency(false);
      return true;
    });
    return () => {
      back.remove();
      numberAccess.close();
      clearMessage();
    };
  }, []);

  return (
    <NumberAccessProvider access={numberAccess} alwaysShowNumbers={false}>
      <View style={styles.app}>
        <View style={styles.screen}>
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{ headerShown: false, statusBarStyle: 'light' }}
            >
              <Stack.Screen name="Emergency" component={EmergencyScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </View>
        <VaultChrome screen="Emergency" toast={message} />
      </View>
    </NumberAccessProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  screen: { flex: 1 },
});

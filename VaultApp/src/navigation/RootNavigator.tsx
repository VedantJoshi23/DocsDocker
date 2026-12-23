import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { CategoryScreen } from '../screens/category/CategoryScreen';
import { DocumentScreen } from '../screens/document/DocumentScreen';
import { EmergencyScreen } from '../screens/emergency/EmergencyScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { InfoScreen } from '../screens/info/InfoScreen';
import { NearbyScreen } from '../screens/nearby/NearbyScreen';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { RouteScreen } from '../screens/route/RouteScreen';
import type { RootStackParamList } from './routes';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface Props {
  initialScreen: 'Onboarding' | 'Home';
}

export function RootNavigator({ initialScreen }: Props) {
  return (
    <Stack.Navigator
      initialRouteName={initialScreen}
      screenOptions={{ headerShown: false, statusBarStyle: 'dark' }}
    >
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ statusBarStyle: 'light' }}
      />
      <Stack.Screen name="Category" component={CategoryScreen} />
      <Stack.Screen name="Document" component={DocumentScreen} />
      <Stack.Screen
        name="Emergency"
        component={EmergencyScreen}
        options={{ statusBarStyle: 'light' }}
      />
      <Stack.Screen name="Info" component={InfoScreen} />
      <Stack.Screen name="Nearby" component={NearbyScreen} />
      <Stack.Screen name="Route" component={RouteScreen} />
    </Stack.Navigator>
  );
}

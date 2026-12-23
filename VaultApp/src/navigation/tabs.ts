import type { ImageSourcePropType } from 'react-native';
import type { Command } from '../number-access';
import { open } from './navigate';
import type { Destination, RootStackParamList } from './routes';

interface Tab {
  label: string;
  /** Lucide icon, drawn in one colour and tinted by the tab bar. */
  icon: ImageSourcePropType;
  to: Destination;
  screens: (keyof RootStackParamList)[];
  /** What can be said, on any screen, to go there. */
  phrases: string[];
}

export const TABS: Tab[] = [
  {
    label: 'Home',
    icon: require('../../assets/images/tab-home.png'),
    to: { name: 'Home' },
    screens: ['Home'],
    phrases: ['home', 'go home'],
  },
  {
    label: 'Vault',
    icon: require('../../assets/images/tab-vault.png'),
    to: { name: 'Category', params: { catId: 'identity' } },
    screens: ['Category', 'Document'],
    // "Volt" is what recognisers often write for "vault".
    phrases: ['vault', 'volt'],
  },
  {
    label: 'Info',
    icon: require('../../assets/images/tab-info.png'),
    to: { name: 'Info' },
    screens: ['Info'],
    phrases: ['info', 'information'],
  },
  {
    label: 'SOS',
    icon: require('../../assets/images/tab-sos.png'),
    to: { name: 'Emergency' },
    screens: ['Emergency'],
    phrases: ['sos'],
  },
  {
    label: 'Nearby',
    icon: require('../../assets/images/tab-nearby.png'),
    to: { name: 'Nearby' },
    screens: ['Nearby', 'Route'],
    phrases: ['nearby', 'near by', 'nearby services'],
  },
];

export const tabCommands: Command[] = TABS.flatMap(({ label, to, phrases }) =>
  phrases.map(phrase => ({
    phrase,
    label,
    kicker: 'OPENING' as const,
    run: () => open(to),
  })),
);

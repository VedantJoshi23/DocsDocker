import type { ImageSourcePropType } from 'react-native';
import type { Command } from '../number-access';
import { openFromHome } from './navigate';
import type { ScreenName } from './routes';

interface Tab {
  label: string;
  icon: ImageSourcePropType;
  screens: ScreenName[];
  /** What can be said, on any screen, to go there. */
  phrases: string[];
  open: () => void;
}

export const tabs: Tab[] = [
  {
    label: 'Home',
    icon: require('../../assets/images/tab-home.png'),
    screens: ['Home', 'Add', 'Check', 'Details', 'Backup'],
    phrases: ['home', 'go home'],
    open: () => openFromHome(),
  },
  {
    label: 'Vault',
    icon: require('../../assets/images/tab-vault.png'),
    screens: ['Documents', 'Document', 'Pages'],
    // "Volt" is what recognisers often write for "vault".
    phrases: ['vault', 'volt', 'documents', 'my documents'],
    open: () => openFromHome({ name: 'Documents' }),
  },
];

export const tabCommands: Command[] = tabs.flatMap(({ label, phrases, open }) =>
  phrases.map(phrase => ({
    phrase,
    label,
    kicker: 'OPENING' as const,
    run: open,
  })),
);

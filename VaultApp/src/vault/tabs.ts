import type { ImageSourcePropType } from 'react-native';
import { showMine } from '../family/family';
import { useShown } from '../family/shown';
import type { Command } from '../number-access';
import { openVault, showEmergency, useLock } from '../lock/lockStore';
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

/** While the vault is closed, that screen is already in front. */
export function openEmergency() {
  if (useLock.getState().status === 'open') {
    openFromHome({ name: 'Emergency' });
  }
}

/** On the emergency screen of a closed vault, the tabs open the vault first. */
function go(...steps: Parameters<typeof openFromHome>) {
  const { status } = useLock.getState();
  if (status === 'open') {
    openFromHome(...steps);
  } else if (status === 'closed') {
    openVault();
  } else {
    // Not set up yet, or lost: the lock screen explains.
    showEmergency(false);
  }
}

export const tabs: Tab[] = [
  {
    label: 'Home',
    icon: require('../../assets/images/tab-home.png'),
    screens: [
      'Home',
      'Add',
      'Check',
      'Details',
      'Backup',
      'Sync',
      'Voice',
      'Hearing',
      'Family',
      'Code',
      'Relative',
    ],
    phrases: ['home', 'go home'],
    open: () => go(),
  },
  {
    label: 'Vault',
    icon: require('../../assets/images/tab-vault.png'),
    screens: ['Documents', 'Document', 'Versions', 'Pages'],
    // "Volt" is what recognisers often write for "vault".
    phrases: ['vault', 'volt', 'documents', 'my documents'],
    open: () => go({ name: 'Documents' }),
  },
  {
    label: 'Info',
    icon: require('../../assets/images/tab-info.png'),
    screens: ['Info', 'Person', 'Contact', 'Note'],
    phrases: ['info', 'information', 'my information'],
    open: () => go({ name: 'Info' }),
  },
  {
    label: 'SOS',
    icon: require('../../assets/images/tab-sos.png'),
    screens: ['Emergency'],
    phrases: ['sos'],
    open: openEmergency,
  },
  {
    label: 'Nearby',
    icon: require('../../assets/images/tab-nearby.png'),
    screens: ['Nearby', 'Map', 'Route', 'Go', 'Place'],
    phrases: ['nearby', 'near by', 'nearby services', 'map'],
    open: () => go({ name: 'Nearby' }),
  },
];

/** Out of the vault of a relative, or simply Home. */
const backToMine = () => {
  if (useShown.getState().vault) {
    showMine();
  } else {
    go();
  }
};

export const tabCommands: Command[] = [
  ...tabs.flatMap(({ label, phrases, open }) =>
    phrases.map(phrase => ({
      phrase,
      label,
      kicker: 'OPENING' as const,
      run: open,
    })),
  ),
  ...['back to my vault', 'back to my volt', 'back to mine'].map(phrase => ({
    phrase,
    label: 'My vault',
    kicker: 'OPENING' as const,
    run: backToMine,
  })),
];

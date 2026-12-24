import React from 'react';
import { BottomChrome } from '../components/BottomChrome';
import type { ScreenName } from './routes';
import { tabs } from './tabs';

interface Props {
  screen: ScreenName;
  toast: string | null;
}

export function VaultChrome({ screen, toast }: Props) {
  return (
    <BottomChrome
      toast={toast}
      tabs={tabs.map(({ label, icon, screens, open }) => ({
        label,
        icon,
        active: screens.includes(screen),
        onPress: open,
      }))}
    />
  );
}

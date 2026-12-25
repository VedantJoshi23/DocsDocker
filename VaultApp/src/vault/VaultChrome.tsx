import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { BottomChrome } from '../components/BottomChrome';
import { ButtonFace } from '../components/Button';
import { Txt } from '../components/Txt';
import { showMine } from '../family/family';
import { firstName, useShown } from '../family/shown';
import { body, colors, space } from '../theme';
import { useHearing } from './hearing';
import type { ScreenName } from './routes';
import { tabs } from './tabs';

interface Props {
  screen: ScreenName;
  toast: string | null;
}

/** These are about the person holding the phone, whoever's vault is open. */
const OWN_TABS = ['SOS', 'Nearby'];

export function VaultChrome({ screen, toast }: Props) {
  const vault = useShown(s => s.vault);
  useHearing(s => s.nameFirst); // The hint in the panel depends on it.
  const tab = tabs.find(({ screens }) => screens.includes(screen));
  return (
    <>
      {vault && !OWN_TABS.includes(tab?.label ?? '') && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`This is the vault of ${vault.name}. Back to my vault`}
          onPress={showMine}
          style={styles.bar}
        >
          <Txt style={styles.whose}>{`${firstName(vault.name)}’s vault`}</Txt>
          <ButtonFace label="BACK TO MINE" variant="onDark" />
        </Pressable>
      )}
      <BottomChrome
        toast={toast}
        tabs={tabs.map(({ label, icon, open }) => ({
          label,
          icon,
          active: label === tab?.label,
          onPress: open,
        }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: space.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: space.screenX,
    paddingVertical: 6,
    backgroundColor: colors.accent900,
  },
  whose: { ...body(17, { color: colors.onDark, strong: true }), flex: 1 },
});

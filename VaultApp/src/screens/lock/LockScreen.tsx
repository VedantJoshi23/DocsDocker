import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { Txt } from '../../components/Txt';
import {
  openVault,
  setUpVault,
  showEmergency,
  startAgain,
  useLock,
  type LockStatus,
} from '../../lock/lockStore';
import { phoneLock } from '../../lock/words';
import { body, colors, cond, mono, space } from '../../theme';
import { RestorePart } from './RestorePart';

type Shown = Exclude<LockStatus, 'checking' | 'open'>;

const openPhoneSettings = () =>
  Linking.sendIntent('android.settings.SECURITY_SETTINGS').catch(() =>
    Linking.openSettings(),
  );

const pages: Record<
  Shown,
  { title: string; text: string; action: string; run: () => unknown }
> = {
  new: {
    title: 'Set up your vault',
    text: `Oritra opens with the lock your phone already has: ${phoneLock.ways}. There is no new password to remember.`,
    action: 'SET UP MY VAULT',
    run: setUpVault,
  },
  closed: {
    title: 'Your vault is closed',
    text: `Open it with ${phoneLock.ways}.`,
    action: 'OPEN MY VAULT',
    run: openVault,
  },
  noPhoneLock: {
    title: 'Your phone needs a lock first',
    text: `Oritra will hold identity papers, so it works ${phoneLock.setIt}, then come back here.`,
    action: 'OPEN PHONE SETTINGS',
    run: openPhoneSettings,
  },
  keyLost: {
    title: 'This vault cannot be opened any more',
    text: "Your phone's lock was switched off since you last used Oritra, and the phone then destroys the key for safety. Anything Oritra kept on this phone can no longer be read. With a backup you can bring everything back. Otherwise you can set up a new, empty vault.",
    action: 'SET UP A NEW VAULT',
    run: startAgain,
  },
};

export function LockScreen({ status }: { status: Shown }) {
  const { top } = useSafeAreaInsets();
  const message = useLock(s => s.message);
  const page = pages[status];

  return (
    <Screen statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 20 }]}>
        <Txt style={styles.name}>ORITRA</Txt>
        <Txt accessibilityRole="header" style={styles.title}>
          {page.title}
        </Txt>
        <Txt style={styles.text}>{page.text}</Txt>
      </View>
      <View style={styles.content}>
        <PrimaryAction label={page.action} size={18} onPress={page.run} />
        <Txt accessibilityLiveRegion="polite" style={styles.message}>
          {message ?? ''}
        </Txt>
        <Button
          label="EMERGENCY"
          accessibilityLabel="Emergency, without opening the vault"
          variant="secondary"
          size={18}
          onPress={() => showEmergency(true)}
        />
        {(status === 'new' || status === 'keyLost') && <RestorePart />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: space.onboardX,
    paddingBottom: 20,
    backgroundColor: colors.accent900,
  },
  name: {
    ...mono(10, { color: colors.onDark, tracking: 0.14, height: 1.55 }),
    opacity: 0.7,
  },
  title: { ...cond(30, { color: colors.onDark }), marginTop: 8 },
  text: {
    ...body(16, { color: colors.onDark, height: 1.5 }),
    marginTop: 8,
    opacity: 0.9,
  },
  content: { padding: space.onboardX },
  message: { ...body(16), marginVertical: 14 },
});

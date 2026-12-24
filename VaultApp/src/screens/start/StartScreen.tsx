import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { Txt } from '../../components/Txt';
import { closeVault } from '../../lock/lockStore';
import { body, colors, cond, mono, space } from '../../theme';

/** Stands in for Home until documents can be added (step 3 of ADR-0002). */
export function StartScreen() {
  const { top } = useSafeAreaInsets();
  return (
    <Screen statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 20 }]}>
        <Txt style={styles.name}>VAULT</Txt>
        <Txt accessibilityRole="header" style={styles.title}>
          Your vault is open
        </Txt>
        <Txt style={styles.text}>
          It is empty. Adding documents is not built yet.
        </Txt>
      </View>
      <View style={styles.content}>
        <PrimaryAction label="CLOSE MY VAULT" size={18} onPress={closeVault} />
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
  title: { ...cond(30, { color: colors.onDark, height: 1.05 }), marginTop: 8 },
  text: {
    ...body(16, { color: colors.onDark, height: 1.5 }),
    marginTop: 8,
    opacity: 0.9,
  },
  content: { padding: space.onboardX },
});

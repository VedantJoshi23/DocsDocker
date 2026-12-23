import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, cond, space } from '../theme';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props {
  label: string;
  n: number | null;
  /** Spoken by screen readers when the visible label is too terse. */
  accessibilityLabel?: string;
  onPress: () => void;
}

/** Centred action in an equal-width row of tiles. */
export function ActionTile({ label, n, accessibilityLabel, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <NumberBadge n={n} placement="corner" />
      <Txt style={styles.label}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  pressed: { backgroundColor: colors.accent200 },
  label: { ...cond(15), textAlign: 'center' },
});

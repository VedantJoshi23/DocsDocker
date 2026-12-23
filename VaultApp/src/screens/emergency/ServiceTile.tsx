import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { NumberBadge } from '../../components/NumberBadge';
import { Txt } from '../../components/Txt';
import { colors, cond, mono } from '../../theme';

interface Props {
  number: string;
  label: string;
  n: number | null;
  onPress: () => void;
}

export function ServiceTile({ number, label, n, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${label.toLowerCase()}, ${number}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <NumberBadge n={n} placement="corner" />
      <Txt style={cond(24, { color: colors.accent800 })}>{number}</Txt>
      <Txt style={styles.label}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  pressed: { backgroundColor: colors.accent200 },
  label: mono(9.5, { color: colors.ink55, height: 1.3 }),
});

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { body, colors, space } from '../theme';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props {
  label: string;
  n: number | null;
  selected: boolean;
  onPress: () => void;
}

/** One answer out of several. */
export function Choice({ label, n, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <NumberBadge n={n} placement="inline" />
      <View style={[styles.dot, selected && styles.dotOn]} />
      <Txt style={styles.label}>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    minHeight: space.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  selected: { borderColor: colors.accent, backgroundColor: colors.accent100 },
  pressed: { backgroundColor: colors.accent200 },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.ink45,
  },
  dotOn: { borderWidth: 5, borderColor: colors.accent },
  label: { ...body(16, { height: 1.25 }), flex: 1 },
});

import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, cond } from '../theme';
import { CornerMarks } from './BlueprintBox';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props {
  label: string;
  n?: number | null;
  size?: number;
  onPress: () => void;
}

/** Full-width solid button wearing the blueprint corner marks. */
export function PrimaryAction({ label, n = null, size = 15, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { paddingVertical: size - 1 },
        pressed && styles.pressed,
      ]}
    >
      <NumberBadge n={n} placement="corner" onAccent />
      <Txt
        style={[
          cond(size, { color: colors.bg }),
          { letterSpacing: 0.06 * size },
          styles.label,
        ]}
      >
        {label}
      </Txt>
      <CornerMarks />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  pressed: { backgroundColor: colors.accent700 },
  label: { textAlign: 'center' },
});

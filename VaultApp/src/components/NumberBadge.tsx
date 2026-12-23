import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, mono } from '../theme';
import { Txt } from './Txt';

interface Props {
  /** null while numbers are hidden: the badge then takes no space at all. */
  n: number | null;
  /** corner = pinned over a tile's border; inline = first item in a row. */
  placement: 'corner' | 'inline';
  /** Light chip, dark numeral: for badges on a solid accent button. */
  onAccent?: boolean;
}

export function NumberBadge({ n, placement, onAccent = false }: Props) {
  if (n === null) {
    return null;
  }
  return (
    <View
      style={[
        styles.badge,
        placement === 'corner' && styles.corner,
        onAccent && styles.light,
      ]}
    >
      <Txt style={[styles.text, onAccent && styles.lightText]}>{n}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 20,
    minHeight: 20,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  corner: { position: 'absolute', top: -1, left: -1, zIndex: 1 },
  /** Inset, or it would match the page and look like a notch in the button. */
  light: { top: 5, left: 5, backgroundColor: colors.onDark },
  lightText: { color: colors.accent900 },
  text: mono(11, { color: colors.bg, medium: true, tracking: 0, height: 1.2 }),
});

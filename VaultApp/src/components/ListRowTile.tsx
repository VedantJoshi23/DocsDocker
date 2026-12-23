import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { body, colors, mono, space } from '../theme';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props {
  n: number | null;
  title: string;
  meta?: string;
  trailing?: ReactNode;
  titleSize?: number;
  /** Centre the badge and trailing item on a two-line row. */
  centered?: boolean;
  accessibilityLabel?: string;
  onPress: () => void;
}

/** Numbered list row with a hairline rule. Grows with the text scale. */
export function ListRowTile({
  n,
  title,
  meta,
  trailing,
  titleSize = 15.5,
  centered = false,
  accessibilityLabel,
  onPress,
}: Props) {
  const topAligned = meta !== undefined && !centered;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        topAligned && styles.top,
        pressed && styles.pressed,
      ]}
    >
      {n !== null && (
        <View style={topAligned && styles.badgeTop}>
          <NumberBadge n={n} placement="inline" />
        </View>
      )}
      <View style={styles.text}>
        <Txt style={body(titleSize, { height: 1.2 })}>{title}</Txt>
        {meta !== undefined && <Txt style={styles.meta}>{meta}</Txt>}
      </View>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: space.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  top: { alignItems: 'flex-start' },
  badgeTop: { marginTop: 2 },
  pressed: { backgroundColor: colors.accent200 },
  text: { flex: 1 },
  meta: mono(10.5, { color: colors.ink55, height: 1.3 }),
});

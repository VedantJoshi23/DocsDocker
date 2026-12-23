import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { NumberBadge } from '../../components/NumberBadge';
import { Txt } from '../../components/Txt';
import type { Category } from '../../data/types';
import { colors, cond, mono } from '../../theme';

interface Props {
  category: Category;
  count: number;
  n: number | null;
  onPress: () => void;
}

export function CategoryTile({ category, count, n, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${count} documents`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <NumberBadge n={n} placement="corner" />
      <Txt style={styles.count}>{count}</Txt>
      <Txt style={styles.name}>{category.name}</Txt>
      <Txt style={styles.sub}>{category.sub}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    paddingTop: 14,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  pressed: { backgroundColor: colors.accent200 },
  count: {
    ...cond(34, { color: colors.accent800, height: 1 }),
    textAlign: 'right',
  },
  name: { ...cond(18), marginTop: 6 },
  sub: { ...mono(9.5, { color: colors.ink55, height: 1.3 }), marginTop: 3 },
});

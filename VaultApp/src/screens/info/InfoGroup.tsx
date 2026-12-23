import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { NumberBadge } from '../../components/NumberBadge';
import { SpecRow } from '../../components/SpecRow';
import { Txt } from '../../components/Txt';
import { colors, eyebrow, mono, space } from '../../theme';

const MASK = '••••••';

interface Props {
  group: string;
  items: { k: string; v: string }[];
  open: boolean;
  n: number | null;
  onToggle: () => void;
}

export function InfoGroup({ group, items, open, n, onToggle }: Props) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={group}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <NumberBadge n={n} placement="inline" />
        <Txt style={styles.name}>{group}</Txt>
        <Txt style={styles.state}>{open ? 'HIDE' : 'SHOW'}</Txt>
      </Pressable>
      <View>
        {items.map(item => (
          <SpecRow
            key={item.k}
            label={item.k}
            value={open ? item.v : MASK}
            accessibilityLabel={open ? undefined : `${item.k}, hidden`}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: space.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    // Solid ink, not the usual hairline divider.
    borderBottomColor: colors.text,
  },
  pressed: { backgroundColor: colors.accent200 },
  name: { ...eyebrow, flex: 1 },
  state: mono(10, { color: colors.accent800 }),
});

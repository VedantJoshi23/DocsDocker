import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Txt } from '../../components/Txt';
import { colors, mono, space } from '../../theme';

const ROWS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [0]];

export function Keypad({ onPress }: { onPress: (digit: number) => void }) {
  return (
    <View style={styles.grid}>
      {ROWS.map(row => (
        <View key={row[0]} style={styles.row}>
          {row.map(digit => (
            <Pressable
              key={digit}
              accessibilityRole="button"
              accessibilityLabel={digit === 0 ? '0, back' : String(digit)}
              onPress={() => onPress(digit)}
              style={({ pressed }) => [styles.key, pressed && styles.pressed]}
            >
              <Txt style={styles.digit}>{digit === 0 ? '0 ←' : digit}</Txt>
            </Pressable>
          ))}
          {/* Keep 0 in the first column of the three-column grid. */}
          {row.length === 1 &&
            [1, 2].map(i => <View key={-i} style={styles.gap} />)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 6, marginTop: 10 },
  row: { flexDirection: 'row', gap: 6 },
  key: {
    flex: 1,
    minHeight: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  gap: { flex: 1, borderWidth: 1, borderColor: 'transparent' },
  pressed: { backgroundColor: colors.accent200 },
  digit: mono(19, { medium: true, tracking: 0, height: 1.2 }),
});

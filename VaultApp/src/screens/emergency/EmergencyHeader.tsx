import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import { user } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import { useNumbersVisible } from '../../number-access';
import { colors, cond, mono, space } from '../../theme';

const STATS = [
  { label: 'BLOOD', value: user.blood },
  { label: 'ALLERGY', value: user.allergy },
  { label: 'ABHA', value: user.abha },
];

export function EmergencyHeader() {
  const { top } = useSafeAreaInsets();
  const numbersVisible = useNumbersVisible();
  return (
    <View style={[styles.header, { paddingTop: top + 18 }]}>
      <View style={styles.top}>
        <Button
          label={numbersVisible ? '← 0' : '←'}
          accessibilityLabel="Back"
          variant="onDark"
          onPress={goBack}
        />
        <Txt style={styles.eyebrow}>EMERGENCY PROFILE</Txt>
      </View>
      <Txt accessibilityRole="header" style={styles.name}>
        {`${user.name}, ${user.age}`}
      </Txt>
      <View style={styles.stats}>
        {STATS.map(stat => (
          <View key={stat.label} accessible>
            <Txt style={styles.statLabel}>{stat.label}</Txt>
            <Txt style={cond(20, { color: colors.onDark })}>{stat.value}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: space.screenX,
    paddingBottom: 16,
    backgroundColor: colors.accent900,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: {
    ...mono(10, { color: colors.onDark, tracking: 0.14 }),
    flex: 1,
    opacity: 0.7,
  },
  name: { ...cond(30, { color: colors.onDark, height: 1.05 }), marginTop: 12 },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 18,
    rowGap: 8,
    marginTop: 10,
  },
  statLabel: { ...mono(9.5, { color: colors.onDark }), opacity: 0.7 },
});

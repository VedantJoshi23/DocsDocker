import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Txt } from '../components/Txt';
import { useNumbersVisible } from '../number-access';
import { colors, cond, mono, space } from '../theme';
import type { Card } from './card';
import { nameAndAge } from './words';

interface Props {
  card: Card | null;
  /** The others whose details are kept here. */
  others: Card[];
  onChoose: (id: string) => void;
  onBack: () => void;
}

export function EmergencyHeader({ card, others, onChoose, onBack }: Props) {
  const { top } = useSafeAreaInsets();
  const numbersVisible = useNumbersVisible();
  const stats = [
    { label: 'BLOOD', value: card?.blood },
    { label: 'ALLERGY', value: card?.allergies },
    { label: 'ABHA', value: card?.abha && `•• ${card.abha}` },
  ].filter(stat => stat.value);
  return (
    <View style={[styles.header, { paddingTop: top + 18 }]}>
      <View style={styles.top}>
        <Button
          label={numbersVisible ? '← 0' : '←'}
          accessibilityLabel="Back"
          variant="onDark"
          onPress={onBack}
        />
        <Txt style={styles.eyebrow}>EMERGENCY PROFILE</Txt>
      </View>
      <Txt accessibilityRole="header" style={styles.name}>
        {card ? nameAndAge(card) : 'Emergency'}
      </Txt>
      <View style={styles.stats}>
        {stats.map(stat => (
          <View key={stat.label} accessible style={styles.stat}>
            <Txt style={styles.statLabel}>{stat.label}</Txt>
            <Txt style={cond(20, { color: colors.onDark })}>{stat.value}</Txt>
          </View>
        ))}
      </View>
      {others.length > 0 && (
        <View style={styles.others}>
          {others.map(({ id, name }) => (
            <Button
              key={id}
              label={name}
              accessibilityLabel={`Show ${name}`}
              variant="onDark"
              onPress={() => onChoose(id)}
            />
          ))}
        </View>
      )}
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
  stat: { flexShrink: 1 },
  statLabel: { ...mono(9.5, { color: colors.onDark }), opacity: 0.7 },
  others: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
});

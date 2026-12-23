import React from 'react';
import { StyleSheet, View } from 'react-native';
import { body, colors, mono } from '../theme';
import { Txt } from './Txt';

interface Props {
  label: string;
  value: string;
  /** The last row in a list has no rule. */
  last?: boolean;
  accessibilityLabel?: string;
}

export function SpecRow({
  label,
  value,
  last = false,
  accessibilityLabel,
}: Props) {
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[styles.row, !last && styles.rule]}
    >
      <Txt style={styles.label}>{label}</Txt>
      <Txt style={styles.value}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 9,
  },
  rule: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  label: { ...body(13.5, { color: colors.ink60 }), flexShrink: 0 },
  value: { ...mono(12.5), flexShrink: 1, textAlign: 'right' },
});

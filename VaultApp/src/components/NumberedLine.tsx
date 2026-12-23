import React from 'react';
import { StyleSheet, View } from 'react-native';
import { body, colors, mono } from '../theme';
import { Txt } from './Txt';

interface Props {
  /** 1-based; shown as "01". Reading order only, never a spoken target. */
  index: number;
  text: string;
  trailing?: string;
  paddingVertical?: number;
}

export function NumberedLine({
  index,
  text,
  trailing,
  paddingVertical = 10,
}: Props) {
  return (
    <View accessible style={[styles.line, { paddingVertical }]}>
      <Txt style={styles.index}>{String(index).padStart(2, '0')}</Txt>
      <Txt style={styles.text}>{text}</Txt>
      {trailing !== undefined && <Txt style={styles.trailing}>{trailing}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  index: {
    ...mono(10, { color: colors.accent700 }),
    minWidth: 18,
    marginTop: 3,
  },
  text: { ...body(14.5), flex: 1 },
  trailing: { ...mono(10.5, { color: colors.ink50 }), marginTop: 2 },
});

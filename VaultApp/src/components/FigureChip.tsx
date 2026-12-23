import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, mono } from '../theme';
import { Txt } from './Txt';

/** Small mono caption that sits on top of a figure. */
export function FigureChip({ children }: { children: string }) {
  return (
    <View style={styles.chip}>
      <Txt style={styles.label}>{children}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: 2,
    paddingHorizontal: 5,
    backgroundColor: colors.bg,
  },
  label: mono(10, { color: colors.accent800 }),
});

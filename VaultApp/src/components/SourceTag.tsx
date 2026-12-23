import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { DocSource } from '../data/types';
import { body, colors } from '../theme';
import { Txt } from './Txt';

export function SourceTag({ source }: { source: DocSource }) {
  const tone = tones[source];
  return (
    <View
      style={[
        styles.tag,
        { backgroundColor: tone.fill, borderColor: tone.border },
      ]}
    >
      <Txt style={[styles.label, { color: tone.ink }]}>{source}</Txt>
    </View>
  );
}

const tones: Record<DocSource, { fill: string; border: string; ink: string }> =
  {
    DIGILOCKER: {
      fill: colors.accent100,
      border: colors.accent100,
      ink: colors.accent800,
    },
    DRIVE: {
      fill: colors.neutral100,
      border: colors.neutral100,
      ink: colors.neutral800,
    },
    UPLOADED: {
      fill: 'transparent',
      border: colors.accent,
      ink: colors.accent,
    },
  };

const styles = StyleSheet.create({
  tag: { borderWidth: 1, paddingHorizontal: 9, paddingVertical: 2 },
  label: { ...body(11, { height: 1.2 }), letterSpacing: 0.22 },
});

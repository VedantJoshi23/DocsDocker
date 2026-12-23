import React from 'react';
import { StyleSheet } from 'react-native';
import type { VaultDocument } from '../data/types';
import { colors, mono } from '../theme';
import { ListRowTile } from './ListRowTile';
import { Txt } from './Txt';

interface Props {
  doc: VaultDocument;
  n: number | null;
  onPress: () => void;
}

export function DocumentRow({ doc, n, onPress }: Props) {
  return (
    <ListRowTile
      n={n}
      title={doc.title}
      meta={`${doc.issuer} · ${doc.number}`}
      trailing={<Txt style={styles.valid}>{doc.valid}</Txt>}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  valid: {
    ...mono(11, { color: colors.accent800, height: 1.3 }),
    marginTop: 2,
  },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { DocumentRow } from '../../components/DocumentRow';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import type { VaultDocument } from '../../data/types';
import { body, colors, space } from '../../theme';
import { documentTargetId } from './targets';

interface Props {
  query: string;
  results: VaultDocument[];
  numberOf: (id: string) => number | null;
  onOpen: (targetId: string) => void;
}

export function SearchResults({ query, results, numberOf, onOpen }: Props) {
  return (
    <View style={styles.results}>
      <View accessibilityLiveRegion="polite">
        <SectionEyebrow>
          {`${results.length} ${results.length === 1 ? 'result' : 'results'}`}
        </SectionEyebrow>
      </View>
      {results.length === 0 && (
        <Txt style={styles.empty}>{`No documents match “${query}”`}</Txt>
      )}
      {results.map(doc => {
        const id = documentTargetId(doc.id);
        return (
          <DocumentRow
            key={doc.id}
            doc={doc}
            n={numberOf(id)}
            onPress={() => onOpen(id)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  results: { paddingTop: 16, paddingHorizontal: space.screenX },
  empty: { ...body(15, { color: colors.ink60 }), paddingVertical: 12 },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PrimaryAction } from '../../components/PrimaryAction';
import { SourceRows } from '../../components/SourceRows';
import { linkSource } from '../../services/linkSource';

export function SourcesStep({ onNext }: { onNext: () => void }) {
  return (
    <>
      <SourceRows
        emptyText="No source linked yet — you can add them later"
        onLink={linkSource}
      />
      <View style={styles.gap} />
      <PrimaryAction label="CONTINUE" size={16} onPress={onNext} />
    </>
  );
}

const styles = StyleSheet.create({ gap: { height: 16 } });

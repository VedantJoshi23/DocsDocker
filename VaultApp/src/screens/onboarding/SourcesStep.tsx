import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Txt } from '../../components/Txt';
import type { Source } from '../../data/types';
import { documents, sources } from '../../data/vault';
import { documentSources } from '../../services/sources';
import { setLinked, showToast, useAppStore } from '../../store/appStore';
import { colors, cond, mono } from '../../theme';

async function toggle(source: Source, linked: boolean) {
  const service = documentSources[source.key];
  try {
    await (linked ? service.unlink() : service.link());
    setLinked(source.key, !linked);
  } catch {
    showToast(`Could not ${linked ? 'unlink' : 'link'} ${source.name}`);
  }
}

export function SourcesStep({ onNext }: { onNext: () => void }) {
  const linked = useAppStore(s => s.linked);
  const toast = useAppStore(s => s.toast);
  const count = Object.values(linked).filter(Boolean).length;
  const summary = count
    ? `${count} source(s) linked · ${documents.length} documents found`
    : 'No source linked yet — you can add them later';

  return (
    <>
      {sources.map(source => {
        const isLinked = linked[source.key];
        return (
          <BlueprintBox key={source.key} style={styles.row}>
            <View style={styles.text}>
              <Txt style={cond(18)}>{source.name}</Txt>
              <Txt style={styles.note}>{source.note}</Txt>
            </View>
            <Button
              label={isLinked ? 'LINKED' : 'LINK'}
              accessibilityLabel={
                isLinked
                  ? `${source.name} linked. Unlink`
                  : `Link ${source.name}`
              }
              variant={isLinked ? 'secondary' : 'primary'}
              style={styles.button}
              onPress={() => toggle(source, isLinked)}
            />
          </BlueprintBox>
        );
      })}
      <Txt accessibilityLiveRegion="polite" style={styles.summary}>
        {toast ?? summary}
      </Txt>
      <PrimaryAction label="CONTINUE" size={16} onPress={onNext} />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    paddingVertical: 13,
  },
  text: { flex: 1 },
  note: { ...mono(10.5, { color: colors.ink55 }), marginTop: 2 },
  button: { paddingHorizontal: 13 },
  summary: {
    ...mono(10.5, { color: colors.ink50 }),
    marginTop: 4,
    marginBottom: 16,
  },
});

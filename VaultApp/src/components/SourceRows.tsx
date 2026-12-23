import React from 'react';
import { StyleSheet, View } from 'react-native';
import { sources } from '../data/vault';
import type { Source } from '../data/types';
import { useAppStore } from '../store/appStore';
import { colors, cond, mono } from '../theme';
import { BlueprintBox } from './BlueprintBox';
import { Button } from './Button';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props {
  /** Shown under the rows while nothing is linked. */
  emptyText: string;
  /** Left out where there is no number access, as in setup. */
  numberOf?: (source: Source) => number | null;
  onLink: (source: Source, link: boolean) => void;
}

/** One row for each place documents can come from, and a line summing them up. */
export function SourceRows({ emptyText, numberOf, onLink }: Props) {
  const linked = useAppStore(s => s.linked);
  const toast = useAppStore(s => s.toast);
  const count = Object.values(linked).filter(Boolean).length;
  // STUB: linking reaches no real account, so the line says so.
  const summary = count
    ? `${count} source(s) linked · Demo: no account is connected`
    : emptyText;

  return (
    <>
      {sources.map(source => {
        const isLinked = linked[source.key];
        return (
          <BlueprintBox key={source.key} style={styles.row}>
            <NumberBadge n={numberOf?.(source) ?? null} placement="inline" />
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
              onPress={() => onLink(source, !isLinked)}
            />
          </BlueprintBox>
        );
      })}
      <Txt accessibilityLiveRegion="polite" style={styles.summary}>
        {toast ?? summary}
      </Txt>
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
  summary: { ...mono(10.5, { color: colors.ink50 }), marginTop: 4 },
});

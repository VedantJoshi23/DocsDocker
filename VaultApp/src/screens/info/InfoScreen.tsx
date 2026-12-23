import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SourceRows } from '../../components/SourceRows';
import { Txt } from '../../components/Txt';
import {
  useRevealedToast,
  useScrollReveal,
} from '../../components/useScrollReveal';
import type { Source } from '../../data/types';
import { infoGroups, infoMeta } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import { useScreenTargets } from '../../number-access';
import { linkSource } from '../../services/linkSource';
import { useAppStore } from '../../store/appStore';
import { colors, eyebrow, space } from '../../theme';
import { InfoGroup } from './InfoGroup';
import { infoTargets, sourceTargetId } from './targets';

const SOURCES = 'sources';

export function InfoScreen() {
  // Kept here, not in the store: leaving the screen must hide everything.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();
  const setOpen = useCallback(
    (group: string, open: boolean) => {
      setOpenGroups(groups => ({ ...groups, [group]: open }));
      if (open) {
        reveal(group);
      }
    },
    [reveal],
  );
  const linked = useAppStore(s => s.linked);
  const link = useCallback(
    (source: Source, wanted: boolean) => {
      reveal(SOURCES);
      linkSource(source, wanted);
    },
    [reveal],
  );
  useRevealedToast(reveal, SOURCES);
  const targets = useMemo(
    () => infoTargets(openGroups, setOpen, linked, link),
    [openGroups, setOpen, linked, link],
  );
  const numberOf = useScreenTargets(targets);

  return (
    <Screen {...scrollProps}>
      <ScreenHeader title="My information" meta={infoMeta} onBack={goBack} />
      <View style={styles.lead} />
      {infoGroups.map(({ group, items }, i) => (
        <View
          key={group}
          style={styles.group}
          onLayout={onSectionLayout(group)}
        >
          <InfoGroup
            group={group}
            items={items}
            open={openGroups[group] === true}
            n={numberOf(group)}
            onToggle={targets[i].run}
          />
        </View>
      ))}
      <View style={styles.group} onLayout={onSectionLayout(SOURCES)}>
        <Txt accessibilityRole="header" style={styles.heading}>
          Connected sources
        </Txt>
        <SourceRows
          emptyText="No source linked yet"
          numberOf={source => numberOf(sourceTargetId(source.key))}
          onLink={link}
        />
      </View>
      <View style={styles.tail} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { height: 8 },
  group: { paddingTop: 8, paddingHorizontal: space.screenX },
  // Matches the group headers, without their button.
  heading: {
    ...eyebrow,
    marginBottom: 14,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.text,
  },
  tail: { height: 20 },
});

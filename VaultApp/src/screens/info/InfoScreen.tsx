import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useScrollReveal } from '../../components/useScrollReveal';
import { infoGroups, infoMeta } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import { useScreenTargets } from '../../number-access';
import { space } from '../../theme';
import { InfoGroup } from './InfoGroup';
import { infoTargets } from './targets';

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
  const targets = useMemo(
    () => infoTargets(openGroups, setOpen),
    [openGroups, setOpen],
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
      <View style={styles.tail} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { height: 8 },
  group: { paddingTop: 8, paddingHorizontal: space.screenX },
  tail: { height: 20 },
});

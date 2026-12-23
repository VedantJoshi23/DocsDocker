import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionTile } from '../../components/ActionTile';
import { BlueprintBox } from '../../components/BlueprintBox';
import { FigureChip } from '../../components/FigureChip';
import { Hatch } from '../../components/Hatch';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SpecRow } from '../../components/SpecRow';
import { documentById } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import type { RootStackParamList } from '../../navigation/routes';
import { useScreenTargets } from '../../number-access';
import { useAppStore } from '../../store/appStore';
import { space } from '../../theme';
import { documentActions } from './targets';

type Props = NativeStackScreenProps<RootStackParamList, 'Document'>;

export function DocumentScreen({ route }: Props) {
  const doc = documentById(route.params.docId);
  const actions = useMemo(() => documentActions(doc.id), [doc.id]);
  const numberOf = useScreenTargets(actions);
  const offline = useAppStore(s => s.savedOffline[doc.id]) ?? doc.offline;
  const toast = useAppStore(s => s.toast);

  return (
    <Screen>
      <ScreenHeader
        title={doc.title}
        meta={toast ?? doc.issuer}
        onBack={goBack}
      />

      <View style={styles.block}>
        <BlueprintBox style={styles.preview}>
          <Hatch />
          <FigureChip>DOCUMENT PREVIEW</FigureChip>
          <FigureChip>{doc.source}</FigureChip>
        </BlueprintBox>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>Record</SectionEyebrow>
        <SpecRow label="Number" value={doc.number} />
        <SpecRow label="Issued by" value={doc.issuer} />
        <SpecRow label="Valid" value={doc.valid} />
        <SpecRow label="Held in" value={doc.source} />
        <SpecRow label="Offline copy" value={offline} last />
      </View>

      <View style={[styles.block, styles.actions]}>
        {actions.map(action => (
          <ActionTile
            key={action.id}
            label={action.tile}
            accessibilityLabel={action.label}
            n={numberOf(action.id)}
            onPress={action.run}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  preview: {
    height: 186,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 10,
  },
  actions: { flexDirection: 'row', gap: space.tileGap, paddingBottom: 16 },
});

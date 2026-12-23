import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionTile } from '../../components/ActionTile';
import { BlueprintBox } from '../../components/BlueprintBox';
import { NumberedLine } from '../../components/NumberedLine';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import {
  useRevealedToast,
  useScrollReveal,
} from '../../components/useScrollReveal';
import { placeById } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import type { RootStackParamList } from '../../navigation/routes';
import { useScreenTargets } from '../../number-access';
import { colors, cond, mono, space } from '../../theme';
import { routeActions } from './targets';

type Props = NativeStackScreenProps<RootStackParamList, 'Route'>;

const NOTE = 'note';

export function RouteScreen({ route }: Props) {
  const place = placeById(route.params.placeId);
  const actions = useMemo(() => routeActions(place), [place]);
  const numberOf = useScreenTargets(actions);
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();
  const toast = useRevealedToast(reveal, NOTE);

  return (
    <Screen {...scrollProps}>
      <ScreenHeader
        title={place.name}
        titleSize={21}
        meta={`${place.type} · ${place.hours}`}
        onBack={goBack}
      />

      <View style={styles.block}>
        <BlueprintBox style={styles.stats}>
          <Stat label="DISTANCE" value={place.dist} />
          <Stat label="CAB" value={place.mins} />
          <View style={styles.mapData}>
            <Stat label="MAP DATA" value="SAMPLE" color={colors.accent800} />
          </View>
        </BlueprintBox>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>Turn by turn</SectionEyebrow>
        {place.steps.map((step, i) => (
          <NumberedLine
            key={step.text}
            index={i + 1}
            text={step.text}
            trailing={step.d}
            paddingVertical={12}
          />
        ))}
      </View>

      <View style={[styles.block, styles.actions]}>
        {actions.map(action => (
          <ActionTile
            key={action.id}
            label={action.tile}
            accessibilityLabel={
              action.id === 'call' ? `Call ${place.name}` : action.label
            }
            n={numberOf(action.id)}
            onPress={action.run}
          />
        ))}
      </View>

      <View style={styles.footer} onLayout={onSectionLayout(NOTE)}>
        <Txt accessibilityLiveRegion="polite" style={styles.note}>
          {toast ?? 'Demo: these are sample directions.'}
        </Txt>
      </View>
    </Screen>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <View accessible>
      <Txt style={styles.statLabel}>{label}</Txt>
      <Txt style={cond(22, { color })}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 18,
    rowGap: 8,
    paddingVertical: 13,
  },
  mapData: { flexGrow: 1, alignItems: 'flex-end' },
  statLabel: mono(9.5, { color: colors.ink50 }),
  actions: { flexDirection: 'row', gap: space.tileGap },
  footer: {
    paddingTop: 10,
    paddingHorizontal: space.screenX,
    paddingBottom: 16,
  },
  note: mono(10, { color: colors.ink50 }),
});

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { ActionTile } from '../../components/ActionTile';
import { BlueprintBox } from '../../components/BlueprintBox';
import { MapButton } from '../../components/MapButton';
import { NumberedLine } from '../../components/NumberedLine';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { call } from '../../emergency/targets';
import { distance, phoneNumber } from '../../emergency/words';
import { AREA } from '../../map/area';
import { CityMap } from '../../map/CityMap';
import { kindName, type Place } from '../../map/places';
import { planRoute, type Plan } from '../../map/plan';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, cond, mono, space } from '../../theme';
import { say, useMessage } from '../message';
import { goBack, open } from '../navigate';
import { findPlace, usePlaces } from '../places';
import type { VaultRoutes } from '../routes';
import { useWhereIAm } from '../usePosition';
import { WherePart, whereTargets } from './WherePart';

type Props = NativeStackScreenProps<VaultRoutes, 'Route'>;

export function RouteScreen({ route }: Props) {
  const place = usePlaces(s => findPlace(s.places, route.params.place));
  return place ? <Shown place={place} /> : <Screen>{null}</Screen>;
}

export const problems: Record<NonNullable<Plan['problem']>, string> = {
  outside: `The saved map covers ${AREA.name}. For other places, use your other map app.`,
  no_route: 'No road was found to this place. Try your other map app.',
  no_map: 'The saved map could not be read. Try your other map app.',
};

export const minutes = (seconds: number) =>
  `${Math.max(1, Math.round(seconds / 60))} MIN`;

/** Hands over only where the place is, not where the phone is. */
async function openOtherMap({ latitude, longitude, name }: Place) {
  const at = `${latitude},${longitude}`;
  const label = encodeURIComponent(name).replace(/[()]/g, '');
  try {
    await Linking.openURL(
      Platform.OS === 'ios'
        ? `maps://?ll=${at}&q=${label}`
        : `geo:${at}?q=${at}(${label})`,
    );
  } catch {
    say('This phone has no other map app.');
  }
}

type Action = Target & { tile: string };

function Shown({ place }: { place: Place }) {
  const { state, fix } = useWhereIAm();
  const message = useMessage(s => s.message);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [start, setStart] = useState(fix);
  const { id, latitude, longitude } = place;

  // Planned once, from the first position that arrives.
  useEffect(() => {
    if (fix && !start) {
      setStart(fix);
    }
  }, [fix, start]);
  useEffect(() => {
    let stale = false;
    if (start) {
      planRoute(start, { latitude, longitude }).then(
        next => stale || setPlan(next),
      );
    }
    return () => {
      stale = true;
    };
  }, [start, latitude, longitude]);

  const found = plan?.route ?? null;
  const actions = useMemo((): Action[] => {
    const number = place.phone && phoneNumber(place.phone);
    return [
      ...(found
        ? [
            {
              id: 'go',
              tile: 'NAVIGATE',
              label: 'Start navigation',
              kicker: 'STARTING' as const,
              run: () => open({ name: 'Go', params: { place: id } }),
            },
          ]
        : []),
      ...(number
        ? [
            {
              id: 'call',
              tile: 'CALL',
              label: `Call ${place.name}`,
              kicker: 'CALLING' as const,
              run: () => {
                call(number, place.name);
              },
            },
          ]
        : []),
      {
        id: 'other',
        tile: 'OTHER MAP APP',
        label: 'Open in another map app',
        kicker: 'OPENING',
        run: () => {
          openOtherMap(place);
        },
      },
      ...(place.own
        ? [
            {
              id: 'change',
              tile: 'CHANGE',
              label: 'Change this place',
              kicker: 'OPENING' as const,
              run: () => open({ name: 'Place', params: { id } }),
            },
          ]
        : []),
    ];
  }, [found, place, id]);
  const line = found?.points;
  const large = useMemo(
    (): Target => ({
      id: 'map',
      label: 'Large map',
      kicker: 'OPENING',
      run: () =>
        open({ name: 'Map', params: { places: [id], line: line ?? [] } }),
    }),
    [id, line],
  );
  const targets = useMemo(
    () => [...actions, large, ...(start ? [] : whereTargets(state))],
    [actions, large, start, state],
  );
  const numberOf = useScreenTargets(targets);
  const pins = useMemo(
    () => [{ id, latitude, longitude, n: null, label: place.name }],
    [id, latitude, longitude, place.name],
  );

  return (
    <Screen>
      <ScreenHeader
        title={place.name}
        titleSize={21}
        meta={message ?? kindName(place.kind).toUpperCase()}
        onBack={goBack}
      />
      <View style={styles.block}>
        {!start ? (
          <WherePart state={state} numberOf={numberOf} />
        ) : found ? (
          <BlueprintBox style={styles.stats}>
            <Stat label="DISTANCE" value={distance(found.length)} />
            <Stat label="CAB" value={minutes(found.seconds)} />
            <Stat label="MAP DATA" value="OFFLINE" color={colors.accent800} />
          </BlueprintBox>
        ) : (
          <Txt accessibilityLiveRegion="polite" style={body(17)}>
            {plan ? problems[plan.problem!] : 'Working out the way…'}
          </Txt>
        )}
      </View>

      <View style={[styles.block, styles.actions]}>
        {actions.map(({ id: action, tile, label, run }) => (
          <View key={action} style={styles.action}>
            <ActionTile
              label={tile}
              accessibilityLabel={label}
              n={numberOf(action)}
              onPress={run}
            />
          </View>
        ))}
      </View>
      {place.phone && (
        <Txt style={styles.note}>
          {place.own
            ? place.phone
            : `${place.phone} · from OpenStreetMap, not checked`}
        </Txt>
      )}

      <View style={styles.block}>
        <CityMap
          height={230}
          you={plan?.problem === 'outside' ? null : start}
          pins={pins}
          line={line}
        >
          <MapButton
            icon={require('../../../assets/images/map-larger.png')}
            label="Large map"
            n={numberOf('map')}
            onPress={large.run}
          />
        </CityMap>
      </View>

      {found && (
        <View style={[styles.block, styles.last]}>
          <SectionEyebrow>Turn by turn</SectionEyebrow>
          {found.steps.map((step, i) => (
            <NumberedLine
              key={i}
              index={i + 1}
              text={step.text}
              trailing={step.length > 0 ? distance(step.length) : undefined}
              paddingVertical={12}
            />
          ))}
          <Txt style={styles.closing}>
            Worked out on this phone. It knows nothing of traffic or closed
            roads.
          </Txt>
        </View>
      )}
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
      <Txt style={mono(10, { color: colors.ink55 })}>{label}</Txt>
      <Txt style={cond(24, { color })}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tileGap },
  action: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row' },
  note: {
    ...body(15, { color: colors.ink60 }),
    marginTop: 8,
    paddingHorizontal: space.screenX,
  },
  closing: { ...body(15, { color: colors.ink60 }), marginTop: 12 },
  last: { paddingBottom: 20 },
});

import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { MapButton } from '../../components/MapButton';
import { ListRowTile } from '../../components/ListRowTile';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { distance } from '../../emergency/words';
import { AREA, inArea } from '../../map/area';
import { CityMap } from '../../map/CityMap';
import { metresBetween, type Point } from '../../map/geo';
import {
  kindName,
  kinds,
  nearest,
  savedPlaces,
  type Kind,
} from '../../map/places';
import type { Fix } from '../../native/NativeVaultHelp';
import {
  useScreenTargets,
  type Command,
  type Target,
} from '../../number-access';
import { body, colors, cond, space } from '../../theme';
import { useMessage } from '../message';
import { goBack, open } from '../navigate';
import { usePlaces } from '../places';
import { useWhereIAm } from '../usePosition';
import { WherePart, whereTargets } from './WherePart';

const PAGE = 6;
/** The list keeps its order, and its numbers, until the phone has moved on. */
const MOVED_M = 150;

function useSettled(fix: Fix | null): Fix | null {
  const [settled, setSettled] = useState(fix);
  useEffect(() => {
    if (
      fix &&
      (!settled ||
        metresBetween(settled, fix) > MOVED_M ||
        fix.accuracy < settled.accuracy / 4)
    ) {
      setSettled(fix);
    }
  }, [fix, settled]);
  return settled;
}

const phrases: Partial<Record<Kind, string[]>> = {
  HOSPITAL: ['hospital', 'hospitals'],
  CLINIC: ['clinic', 'clinics', 'doctor'],
  PHARMACY: ['pharmacy', 'medical store', 'chemist'],
  POLICE: ['police', 'police station'],
  FIRE: ['fire', 'fire station'],
  'BLOOD BANK': ['blood bank', 'blood'],
};

export function NearbyScreen() {
  const { state, fix } = useWhereIAm();
  const here = useSettled(fix);
  const own = usePlaces(s => s.places);
  const message = useMessage(s => s.message);
  const [kind, setKind] = useState<Kind | null>(null);
  const [count, setCount] = useState(PAGE);
  const outside = here !== null && !inArea(here);

  const all = useMemo(() => {
    const from: Point | null = here;
    // Far away, or not knowing where, a list of a thousand places is no help.
    return nearest(
      here && !outside ? [...own, ...savedPlaces] : own,
      from,
      kind,
    );
  }, [here, outside, own, kind]);
  const places = useMemo(() => all.slice(0, count), [all, count]);

  const targets = useMemo(
    (): Target[] => [
      ...places.map(
        (place): Target => ({
          id: place.id,
          label: place.name,
          kicker: 'ROUTE TO',
          run: () => open({ name: 'Route', params: { place: place.id } }),
        }),
      ),
      ...(all.length > count
        ? [
            {
              id: 'more',
              label: 'More places',
              kicker: 'SHOWING' as const,
              run: () => setCount(count + PAGE),
            },
          ]
        : []),
      {
        id: 'map',
        label: 'Large map',
        kicker: 'OPENING',
        run: () =>
          open({
            name: 'Map',
            params: { places: outside ? [] : places.map(p => p.id) },
          }),
      },
      {
        id: 'add',
        label: 'Add a place',
        kicker: 'OPENING',
        run: () => open({ name: 'Place', params: {} }),
      },
      ...(here ? [] : whereTargets(state)),
    ],
    [places, all.length, count, here, outside, state],
  );
  const filters = useMemo(
    () => [
      { id: null, name: 'All' },
      ...kinds.filter(
        k => k.id !== 'OTHER' || own.some(place => place.kind === 'OTHER'),
      ),
    ],
    [own],
  );
  const choose = (next: Kind | null) => {
    setKind(next);
    setCount(PAGE);
  };
  // Filters are said by name; they are deliberately not numbered.
  const commands = useMemo(
    () =>
      filters.flatMap(({ id, name }) =>
        (id === null ? ['all', 'all places'] : phrases[id] ?? [name]).map(
          (phrase): Command => ({
            phrase: phrase.toLowerCase(),
            label: id === null ? 'All places' : `${name} only`,
            kicker: 'SHOWING',
            active: id === kind,
            run: () => choose(id),
          }),
        ),
      ),
    [filters, kind],
  );
  const numberOf = useScreenTargets(targets, commands);
  const run = (id: string) => targets.find(t => t.id === id)?.run();

  return (
    <Screen>
      <ScreenHeader
        title="Nearby services"
        meta={message ?? 'WORKS WITHOUT A NETWORK'}
        onBack={goBack}
      />
      <View style={styles.block}>
        <CityMap
          height={230}
          you={outside ? null : here}
          pins={(outside ? [] : places).map((place, i) => ({
            ...place,
            n: i + 1,
            label: place.name,
          }))}
          onOpen={run}
          onPress={() => run('map')}
        >
          <MapButton
            icon={require('../../../assets/images/map-larger.png')}
            label="Large map"
            n={numberOf('map')}
            onPress={() => run('map')}
          />
        </CityMap>
      </View>

      <View style={styles.filters}>
        {filters.map(({ id, name }) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={
              id === null ? 'Show all places' : `Show only: ${name}`
            }
            accessibilityState={{ selected: id === kind }}
            onPress={() => choose(id)}
            style={({ pressed }) => [
              styles.filter,
              id === kind && styles.chosen,
              pressed && styles.pressed,
            ]}
          >
            <Txt style={body(15, { height: 1.2 })}>{name}</Txt>
          </Pressable>
        ))}
      </View>

      <View style={[styles.block, styles.list]}>
        {!here && <WherePart state={state} numberOf={numberOf} />}
        {outside && (
          <Txt style={body(17)}>
            {`The saved map covers ${AREA.name}. You are outside it, so only your own places are listed.`}
          </Txt>
        )}
        {here && !outside && (
          <SectionEyebrow>Nearest first, in a straight line</SectionEyebrow>
        )}
        {places.map(place => (
          <ListRowTile
            key={place.id}
            n={numberOf(place.id)}
            title={place.name}
            titleSize={17}
            meta={[kindName(place.kind), place.own && 'added by you']
              .filter(Boolean)
              .join(' · ')}
            centered
            trailing={
              place.away !== null && (
                <Txt style={cond(18, { color: colors.accent800 })}>
                  {distance(place.away)}
                </Txt>
              )
            }
            onPress={() => run(place.id)}
          />
        ))}
        {here && !outside && places.length === 0 && (
          <Txt style={styles.empty}>
            None on the map. You can add the ones you know.
          </Txt>
        )}
        {all.length > count && (
          <Button
            label="MORE PLACES"
            n={numberOf('more')}
            variant="secondary"
            size={16}
            style={styles.button}
            onPress={() => run('more')}
          />
        )}
        <Button
          label="ADD A PLACE"
          n={numberOf('add')}
          variant="secondary"
          size={16}
          style={styles.button}
          onPress={() => run('add')}
        />
        <Txt style={styles.source}>
          Places are from OpenStreetMap and may be out of date. In danger, call
          108, 100 or 112 first.
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 14, paddingHorizontal: space.screenX },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 14,
    paddingHorizontal: space.screenX,
  },
  filter: {
    minHeight: space.minTarget,
    minWidth: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.accent400,
  },
  chosen: { backgroundColor: colors.accent200, borderColor: colors.accent },
  pressed: { backgroundColor: colors.accent200 },
  list: { paddingBottom: 20 },
  empty: { ...body(16, { color: colors.ink60 }), paddingVertical: 12 },
  button: { marginTop: 12 },
  source: { ...body(15, { color: colors.ink60 }), marginTop: 16 },
});

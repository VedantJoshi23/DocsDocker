import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { MapButton } from '../../components/MapButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { inArea } from '../../map/area';
import { CityMap, type MapHandle } from '../../map/CityMap';
import {
  useScreenTargets,
  type Command,
  type Target,
} from '../../number-access';
import { colors } from '../../theme';
import { goBack, open } from '../navigate';
import { findPlace, usePlaces } from '../places';
import type { VaultRoutes } from '../routes';
import { useWhereIAm } from '../usePosition';

type Props = NativeStackScreenProps<VaultRoutes, 'Map'>;

type Action = Target & { icon: number; phrases: string[] };

/** The map of the screen before, large, and free to be moved and zoomed. */
export function MapScreen({ route }: Props) {
  const { places: ids, line } = route.params;
  const own = usePlaces(s => s.places);
  const { fix } = useWhereIAm();
  const here = fix && inArea(fix) ? fix : null;
  const known = here !== null;
  const map = useRef<MapHandle>(null);
  const latest = useRef(here);
  latest.current = here;
  /** With the way on it, there is one place, and its screen is the one before. */
  const only = line !== undefined;

  const places = useMemo(
    () => ids.map(id => findPlace(own, id)).filter(place => !!place),
    [ids, own],
  );
  const actions = useMemo(
    (): Action[] => [
      {
        id: 'closer',
        label: 'Zoom in',
        kicker: 'SHOWING',
        icon: require('../../../assets/images/map-closer.png'),
        phrases: ['closer', 'bigger'],
        run: () => map.current?.zoomBy(1),
      },
      {
        id: 'farther',
        label: 'Zoom out',
        kicker: 'SHOWING',
        icon: require('../../../assets/images/map-farther.png'),
        phrases: ['farther', 'further', 'smaller'],
        run: () => map.current?.zoomBy(-1),
      },
      ...(known
        ? [
            {
              id: 'here',
              label: 'Where I am',
              kicker: 'SHOWING' as const,
              icon: require('../../../assets/images/map-here.png'),
              phrases: ['where am i'],
              run: () => latest.current && map.current?.goTo(latest.current),
            },
          ]
        : []),
    ],
    [known],
  );
  const targets = useMemo(
    (): Target[] => [
      ...(only
        ? []
        : places.map(
            ({ id, name }): Target => ({
              id,
              label: name,
              kicker: 'ROUTE TO',
              run: () => open({ name: 'Route', params: { place: id } }),
            }),
          )),
      ...actions,
    ],
    [only, places, actions],
  );
  const commands = useMemo(
    () =>
      actions.flatMap(({ phrases, label, kicker, run }) =>
        phrases.map((phrase): Command => ({ phrase, label, kicker, run })),
      ),
    [actions],
  );
  const numberOf = useScreenTargets(targets, commands);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={(only && places[0]?.name) || 'Map'}
        meta="MOVE IT, OR ZOOM WITH TWO FINGERS"
        onBack={goBack}
      />
      <View style={styles.map}>
        <CityMap
          ref={map}
          free
          you={here}
          pins={places.map((place, i) => ({
            ...place,
            n: only ? null : i + 1,
            label: place.name,
          }))}
          onOpen={
            only ? undefined : id => targets.find(t => t.id === id)?.run()
          }
          line={line}
        >
          {actions.map(({ id, label, icon, run }) => (
            <MapButton
              key={id}
              icon={icon}
              label={label}
              n={numberOf(id)}
              onPress={run}
            />
          ))}
        </CityMap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  map: { flex: 1, padding: 10 },
});

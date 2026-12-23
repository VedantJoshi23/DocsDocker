import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRowTile } from '../../components/ListRowTile';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { nearbyMeta, placesOfType } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import { useScreenTargets } from '../../number-access';
import { setNearFilter, useAppStore } from '../../store/appStore';
import { colors, cond, mono, space } from '../../theme';
import { FilterChips } from './FilterChips';
import { PlacesMap } from './PlacesMap';
import { filterCommands, nearbyTargets } from './targets';

export function NearbyScreen() {
  const filter = useAppStore(s => s.nearFilter);
  const places = useMemo(() => placesOfType(filter), [filter]);
  const targets = useMemo(() => nearbyTargets(places), [places]);
  const commands = useMemo(() => filterCommands(filter), [filter]);
  const numberOf = useScreenTargets(targets, commands);

  return (
    <Screen>
      <ScreenHeader title="Nearby services" meta={nearbyMeta} onBack={goBack} />

      <View style={styles.map}>
        <PlacesMap places={places} onOpen={i => targets[i].run()} />
      </View>

      <View style={styles.filters}>
        <FilterChips selected={filter} onSelect={setNearFilter} />
      </View>

      <View style={styles.routes}>
        <SectionEyebrow>Routes from here</SectionEyebrow>
        {places.map((place, i) => (
          <ListRowTile
            key={place.id}
            n={numberOf(place.id)}
            title={place.name}
            meta={`${place.type} · ${place.hours} · VIA ${place.via}`}
            trailing={
              <View style={styles.distance}>
                <Txt style={cond(17, { color: colors.accent800 })}>
                  {place.dist}
                </Txt>
                <Txt style={styles.minutes}>{place.mins}</Txt>
              </View>
            }
            onPress={targets[i].run}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: { paddingTop: 14, paddingHorizontal: space.screenX },
  // The chips' touch areas already add space above and below them.
  filters: { paddingTop: 2, paddingHorizontal: space.screenX },
  routes: {
    paddingTop: 2,
    paddingHorizontal: space.screenX,
    paddingBottom: 16,
  },
  distance: { alignItems: 'flex-end' },
  minutes: mono(10, { color: colors.ink50, height: 1.3 }),
});

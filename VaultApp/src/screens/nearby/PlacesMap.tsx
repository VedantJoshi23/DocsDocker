import React from 'react';
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type DimensionValue,
} from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { FigureChip } from '../../components/FigureChip';
import { Hatch } from '../../components/Hatch';
import { Txt } from '../../components/Txt';
import type { Place } from '../../data/types';
import { colors, mono, space } from '../../theme';

const HEIGHT = 190;
const GRID = 32;
/** Where the two roads cross, which is also where the user is. */
const YOU_X: DimensionValue = '34%';
const YOU_Y: DimensionValue = '58%';

interface Props {
  /** The filtered places, in list order: marker numbers follow the list. */
  places: Place[];
  onOpen: (index: number) => void;
}

/** Schematic placeholder, to be replaced by a real offline map. */
export function PlacesMap({ places, onOpen }: Props) {
  const { width } = useWindowDimensions();
  return (
    <BlueprintBox style={styles.figure}>
      <View style={styles.clip}>
        <Hatch />
        {lines(width).map(i => (
          <View key={i} style={[styles.column, { left: (i + 1) * GRID - 1 }]} />
        ))}
        {lines(HEIGHT).map(i => (
          <View key={i} style={[styles.row, { bottom: (i + 1) * GRID - 1 }]} />
        ))}
        <View style={styles.roadAcross} />
        <View style={styles.roadDown} />
        <View style={styles.you} />
        <Txt style={styles.youLabel}>YOU</Txt>
        <View style={styles.badge}>
          <FigureChip>OFFLINE MAP</FigureChip>
        </View>
        {places.map((place, i) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            accessibilityLabel={`Map marker ${i + 1}, ${place.name}`}
            onPress={() => onOpen(i)}
            style={[styles.target, { left: `${place.x}%`, top: `${place.y}%` }]}
          >
            {({ pressed }) => (
              <View style={[styles.marker, pressed && styles.markerPressed]}>
                <Txt style={styles.markerLabel}>{i + 1}</Txt>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </BlueprintBox>
  );
}

const lines = (length: number) =>
  Array.from({ length: Math.floor(length / GRID) }, (_, i) => i);

const styles = StyleSheet.create({
  figure: { height: HEIGHT, padding: 0 },
  clip: { flex: 1, overflow: 'hidden' },
  column: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.mapGrid,
  },
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.mapGrid,
  },
  roadAcross: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: YOU_Y,
    height: 7,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.accent400,
    backgroundColor: colors.accent200,
  },
  roadDown: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: YOU_X,
    width: 7,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.accent400,
    backgroundColor: colors.accent200,
  },
  you: {
    position: 'absolute',
    left: YOU_X,
    top: YOU_Y,
    width: 13,
    height: 13,
    marginLeft: -6.5,
    marginTop: -6.5,
    borderWidth: 3,
    borderColor: colors.bg,
    backgroundColor: colors.accent900,
  },
  youLabel: {
    ...mono(9, { color: colors.accent900 }),
    position: 'absolute',
    left: YOU_X,
    top: YOU_Y,
    marginTop: 12,
    marginLeft: 12,
  },
  badge: { position: 'absolute', right: 8, bottom: 8 },
  /** Full-size touch area, centred on the place; the marker is smaller. */
  target: {
    position: 'absolute',
    width: space.minTarget,
    height: space.minTarget,
    marginLeft: -space.minTarget / 2,
    marginTop: -space.minTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marker: {
    minWidth: 22,
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.bg,
    backgroundColor: colors.accent,
  },
  markerPressed: { backgroundColor: colors.accent900 },
  markerLabel: mono(12, {
    color: colors.bg,
    medium: true,
    tracking: 0,
    height: 1.2,
  }),
});

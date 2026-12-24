import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
} from '@maplibre/maplibre-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../components/BlueprintBox';
import { FigureChip } from '../components/FigureChip';
import { Txt } from '../components/Txt';
import { colors, mono, space } from '../theme';
import { AREA } from './area';
import { around, type Point } from './geo';
import { mapStyle } from './style';

const MIDDLE: [number, number] = [
  (AREA.west + AREA.east) / 2,
  (AREA.south + AREA.north) / 2,
];
const FIT = { top: 36, right: 36, bottom: 40, left: 36 };
const MOVE_MS = 900;

export interface Pin extends Point {
  id: string;
  /** Always shown: it matches the order of the list below the map. */
  n: number;
  label: string;
}

interface Props {
  height?: number;
  /** Where the phone is. */
  you?: Point | null;
  pins?: Pin[];
  onOpen?: (id: string) => void;
  line?: Point[];
  /** Follows the phone, turned the way it is going. */
  follow?: { bearing: number };
  /** Lets the person move the map, and tells where its middle is. */
  onMove?: (middle: Point) => void;
  /** Where a movable map starts. */
  startAt?: Point | null;
}

const lngLat = ({ latitude, longitude }: Point): [number, number] => [
  longitude,
  latitude,
];

/** The saved map, drawn on the phone with no network. */
export function CityMap({
  height,
  you = null,
  pins = [],
  onOpen,
  line,
  follow,
  onMove,
  startAt = null,
}: Props) {
  const shape = useMemo(
    (): GeoJSON.Feature => ({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: (line ?? []).map(lngLat),
      },
    }),
    [line],
  );

  // The camera only gets a new place when it has to move.
  const shown = [...(line ?? []), ...pins, ...(you && !follow ? [you] : [])];
  const box = shown.length > 1 ? around(shown) : null;
  const boxKey = box?.map(side => side.toFixed(3)).join();
  const bounds = useMemo(
    () => box ?? undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [boxKey],
  );
  const still = onMove === undefined;

  return (
    <BlueprintBox style={height ? { ...styles.figure, height } : styles.fill}>
      <View style={styles.clip}>
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={mapStyle}
          androidView="texture"
          attribution={false}
          logo={false}
          compass={false}
          // A map that moves would catch the finger that scrolls the page.
          dragPan={!still}
          touchZoom={!still}
          touchRotate={false}
          touchPitch={false}
          onRegionDidChange={e => {
            // It also reports the place it started at, which nobody chose.
            if (e.nativeEvent.userInteraction) {
              const [longitude, latitude] = e.nativeEvent.center;
              onMove?.({ latitude, longitude });
            }
          }}
        >
          {follow && you ? (
            <Camera
              center={lngLat(you)}
              zoom={16.5}
              bearing={follow.bearing}
              duration={MOVE_MS}
              easing="linear"
            />
          ) : still && bounds ? (
            <Camera bounds={bounds} padding={FIT} duration={0} maxZoom={16} />
          ) : (
            <Camera
              initialViewState={{
                center: startAt ?? you ? lngLat((startAt ?? you)!) : MIDDLE,
                zoom: startAt ?? you ? 15.5 : 10,
              }}
            />
          )}
          {line ? (
            <GeoJSONSource id="route" data={shape}>
              <Layer
                id="route-edge"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': colors.bg, 'line-width': 9 }}
              />
              <Layer
                id="route-line"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': colors.accent800, 'line-width': 5 }}
              />
            </GeoJSONSource>
          ) : null}
          {pins.map(pin => (
            <Marker key={pin.id} id={pin.id} lngLat={lngLat(pin)}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Map marker ${pin.n}, ${pin.label}`}
                onPress={() => onOpen?.(pin.id)}
                style={styles.target}
              >
                <View style={styles.pin}>
                  <Txt style={styles.pinLabel}>{pin.n}</Txt>
                </View>
              </Pressable>
            </Marker>
          ))}
          {you && !onMove ? (
            <Marker id="you" lngLat={lngLat(you)}>
              <View accessibilityLabel="You are here" style={styles.you} />
            </Marker>
          ) : null}
        </Map>
        {onMove && (
          <View pointerEvents="none" style={styles.aim}>
            <View style={styles.aimAcross} />
            <View style={styles.aimDown} />
          </View>
        )}
        <View pointerEvents="none" style={styles.chip}>
          <FigureChip>OFFLINE MAP · © OPENSTREETMAP</FigureChip>
        </View>
      </View>
    </BlueprintBox>
  );
}

const AIM = 34;

const styles = StyleSheet.create({
  figure: { padding: 0 },
  fill: { padding: 0, flex: 1 },
  clip: { flex: 1, overflow: 'hidden', backgroundColor: colors.surface },
  target: {
    width: space.minTarget,
    height: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    minWidth: 24,
    minHeight: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.bg,
    backgroundColor: colors.accent,
  },
  pinLabel: mono(12, {
    color: colors.bg,
    medium: true,
    tracking: 0,
    height: 1.2,
  }),
  you: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: colors.bg,
    backgroundColor: colors.accent900,
  },
  aim: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aimAcross: {
    position: 'absolute',
    width: AIM,
    height: 3,
    backgroundColor: colors.accent900,
  },
  aimDown: {
    position: 'absolute',
    width: 3,
    height: AIM,
    backgroundColor: colors.accent900,
  },
  chip: { position: 'absolute', right: 6, bottom: 6 },
});

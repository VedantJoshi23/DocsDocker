import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import React, {
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
  type Ref,
} from 'react';
import { StyleSheet, View } from 'react-native';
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
const PRESS_MS = 300;
const NEAR = 15.5;

/** For buttons that move the map. */
export interface MapHandle {
  zoomBy: (levels: number) => void;
  goTo: (point: Point) => void;
}

export interface Pin extends Point {
  id: string;
  /** Always shown: it matches the order of the list. Null for the only one. */
  n: number | null;
  label: string;
}

interface Props {
  ref?: Ref<MapHandle>;
  height?: number;
  /** Where the phone is. */
  you?: Point | null;
  pins?: Pin[];
  onOpen?: (id: string) => void;
  line?: Point[];
  /** Follows the phone, turned the way it is going. */
  follow?: { bearing: number };
  /** Lets the person move and zoom the map. */
  free?: boolean;
  /** The person has begun to move it. */
  onTouched?: () => void;
  /** Lets the person choose a point: tells where the middle is, under a cross. */
  onMove?: (middle: Point) => void;
  /** Where a movable map starts. */
  startAt?: Point | null;
  /** Buttons, one below the other at the right. */
  children?: ReactNode;
}

const lngLat = ({ latitude, longitude }: Point): [number, number] => [
  longitude,
  latitude,
];

/** The saved map, drawn on the phone with no network. */
export function CityMap({
  ref,
  height,
  you = null,
  pins = [],
  onOpen,
  line,
  follow,
  free = false,
  onTouched,
  onMove,
  startAt = null,
  children,
}: Props) {
  const map = useRef<MapRef>(null);
  const camera = useRef<CameraRef>(null);
  useImperativeHandle(ref, () => ({
    zoomBy: levels => {
      map.current
        ?.getZoom()
        .then(zoom =>
          camera.current?.zoomTo(zoom + levels, { duration: PRESS_MS }),
        )
        .catch(() => {});
    },
    goTo: point =>
      camera.current?.easeTo({
        center: lngLat(point),
        zoom: NEAR,
        duration: PRESS_MS,
      }),
  }));

  /**
   * The room for the finger is larger than the number, so that of two close
   * numbers one lies over the other. The number nearest to the finger counts.
   */
  const choose = async ([x, y]: [number, number], pressed?: Pin) => {
    let chosen = pressed;
    try {
      const spots = await Promise.all(
        pins.map(pin => map.current!.project(lngLat(pin))),
      );
      const far = spots.map(([left, top]) => Math.hypot(left - x, top - y));
      const least = Math.min(...far);
      if (least < space.minTarget) {
        chosen = pins[far.indexOf(least)];
      }
    } catch {
      // The one that got the press is a good guess.
    }
    if (chosen) {
      onOpen?.(chosen.id);
    }
  };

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
  const still = !free && onMove === undefined;
  const middle = startAt ?? you ?? pins[0];

  return (
    <BlueprintBox style={height ? { ...styles.figure, height } : styles.fill}>
      <View style={styles.clip}>
        <Map
          ref={map}
          style={StyleSheet.absoluteFill}
          mapStyle={mapStyle}
          androidView="texture"
          attribution={false}
          logo={false}
          compass={false}
          // A map that moves would catch the finger that scrolls the page.
          dragPan={!still}
          touchZoom={!still}
          doubleTapZoom={!still}
          doubleTapHoldZoom={!still}
          touchRotate={false}
          touchPitch={false}
          onRegionWillChange={e => {
            if (e.nativeEvent.userInteraction) {
              onTouched?.();
            }
          }}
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
              ref={camera}
              minZoom={9}
              maxZoom={18}
              initialViewState={
                bounds && !onMove
                  ? { bounds, padding: FIT }
                  : {
                      center: middle ? lngLat(middle) : MIDDLE,
                      zoom: middle ? NEAR : 10,
                    }
              }
            />
          )}
          {line?.length ? (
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
            // Only the marker itself hears of a finger: React Native does not find
            // what is in it, because the library's holder around it has no size.
            <Marker
              key={pin.id}
              id={pin.id}
              lngLat={lngLat(pin)}
              onPress={e => choose(e.nativeEvent.point, pin)}
            >
              <View
                accessible
                accessibilityRole="button"
                accessibilityLabel={
                  pin.n === null
                    ? `Map marker, ${pin.label}`
                    : `Map marker ${pin.n}, ${pin.label}`
                }
                accessibilityActions={[{ name: 'activate' }]}
                onAccessibilityAction={() => onOpen?.(pin.id)}
                style={styles.target}
              >
                <View style={styles.pin}>
                  {pin.n !== null && <Txt style={styles.pinLabel}>{pin.n}</Txt>}
                </View>
              </View>
            </Marker>
          ))}
          {you && !onMove ? (
            <Marker
              id="you"
              lngLat={lngLat(you)}
              onPress={e => choose(e.nativeEvent.point)}
            >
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
        <View pointerEvents="box-none" style={styles.buttons}>
          {children}
        </View>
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
  buttons: { position: 'absolute', right: 8, top: 8, gap: 8 },
  chip: { position: 'absolute', right: 6, bottom: 6 },
});

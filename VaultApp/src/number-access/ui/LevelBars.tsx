import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

const MAX_HEIGHT = 16;
const MIN_SCALE = 6 / MAX_HEIGHT;
const CYCLE_MS = 900;
const STAGGER_MS = 130;
const SAMPLES = 24;

/** One cycle of the meter, shifted so bar `index` trails the one before it. */
function levelsFor(index: number) {
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  const lag = (index * STAGGER_MS) / CYCLE_MS;
  return {
    inputRange: points,
    outputRange: points.map(t => {
      const level = (1 - Math.cos(2 * Math.PI * (t - lag))) / 2;
      return MIN_SCALE + (1 - MIN_SCALE) * level;
    }),
  };
}

/** Looping level meter. All bars share one clock so the stagger never drifts. */
export function LevelBars({ count, color }: { count: number; color: string }) {
  const clock = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(clock, {
        toValue: 1,
        duration: CYCLE_MS,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [clock]);

  return (
    <View style={styles.bars}>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              backgroundColor: color,
              transform: [{ scaleY: clock.interpolate(levelsFor(i)) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', gap: 3, height: MAX_HEIGHT },
  bar: { width: 3, height: MAX_HEIGHT, transformOrigin: 'bottom' },
});

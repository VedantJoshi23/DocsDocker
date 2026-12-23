import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

/** Horizontal distance between 45° lines set 8px apart. */
const STEP = 8 * Math.SQRT2;

/** Diagonal line fill for placeholder figures. Fills and clips to its parent. */
export function Hatch() {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const length = height * Math.SQRT2;
  const count = height > 0 ? Math.ceil((width + height) / STEP) : 0;
  return (
    <View
      pointerEvents="none"
      style={styles.clip}
      onLayout={e => setSize(e.nativeEvent.layout)}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[
            styles.line,
            {
              height: length,
              top: (height - length) / 2,
              left: i * STEP - height / 2,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  line: {
    position: 'absolute',
    width: 1,
    backgroundColor: colors.hatch,
    transform: [{ rotate: '-45deg' }],
  },
});

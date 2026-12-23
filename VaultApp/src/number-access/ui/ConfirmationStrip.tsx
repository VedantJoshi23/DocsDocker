import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import { colors, cond, mono } from '../../theme';
import { needsYes } from '../core/types';
import { useNumberAccess, useNumberAccessState } from './context';

/**
 * Read-back: says what is about to happen while the bar drains. Calls and
 * messages have no bar, because they wait for YES instead.
 */
export function ConfirmationStrip() {
  const access = useNumberAccess();
  const pending = useNumberAccessState(s => s.pending);
  const windowMs = useNumberAccessState(s => s.windowMs);
  if (!pending) {
    return null;
  }
  const asks = needsYes(pending);
  return (
    <View>
      <View style={styles.strip}>
        <View style={styles.chip}>
          <Txt style={styles.num}>{pending.num}</Txt>
        </View>
        <View
          accessible
          accessibilityLiveRegion="assertive"
          style={styles.text}
        >
          <Txt style={styles.kicker}>
            {asks ? `${pending.kicker} — ARE YOU SURE?` : pending.kicker}
          </Txt>
          <Txt style={cond(18, { color: colors.onDark })}>{pending.label}</Txt>
        </View>
        <Button label="CANCEL" variant="onDark" onPress={access.cancel} />
        {asks && (
          <Button label="YES" variant="primary" onPress={access.sayYes} />
        )}
      </View>
      {!asks && <DrainBar key={pending.key} duration={windowMs} />}
    </View>
  );
}

function DrainBar({ duration }: { duration: number }) {
  const scaleX = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const drain = Animated.timing(scaleX, {
      toValue: 0,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    drain.start();
    return () => drain.stop();
  }, [duration, scaleX]);

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { transform: [{ scaleX }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.accent900,
  },
  chip: {
    paddingVertical: 4,
    paddingHorizontal: 7,
    backgroundColor: colors.onDark,
  },
  num: mono(14, { color: colors.accent900 }),
  text: { flex: 1 },
  kicker: { ...mono(9.5, { color: colors.onDark }), opacity: 0.7 },
  track: { height: 3, backgroundColor: colors.progressTrack },
  fill: { flex: 1, backgroundColor: colors.accent, transformOrigin: 'left' },
});

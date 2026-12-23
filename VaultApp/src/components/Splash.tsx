import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  PixelRatio,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors, cond, mono } from '../theme';
import { Hatch } from './Hatch';
import { Txt } from './Txt';

const VAULT = { width: 150, height: 190 };
/** The system launch screens show the vault at 120 × 152; start from there. */
const LAUNCH_SCALE = 0.8;
const FRAME = { width: 214, height: 254 };
const MARK = 13;

const DRAW_MS = 750;
const HOLD_MS = 250;
const OPEN_MS = 420;
const FADE_MS = 200;
/** Never let a slow picture hold the app up. */
const PICTURE_LIMIT_MS = 500;

interface Props {
  /** The splash hides whatever is behind it; the app can be mounted. */
  onCovered: () => void;
  /** The app is mounted. Drawing waits for this, or mounting would stall it. */
  ready: boolean;
  onDone: () => void;
}

/**
 * Carries on from the system launch screen, which shows through until the
 * vault picture has loaded. Then a blueprint draws itself around
 * the vault, then the sheet parts down its centre line like vault doors.
 * A tap skips the drawing. With reduced motion it only fades.
 */
export function Splash({ onCovered, ready, onDone }: Props) {
  const { width } = useWindowDimensions();
  const [draw] = useState(() => new Animated.Value(0));
  const [open] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [covered, setCovered] = useState(false);
  const pictures = useRef(0);
  const latest = useRef({ onCovered, onDone });
  latest.current = { onCovered, onDone };

  // One picture per door.
  const pictureLoaded = useCallback(() => {
    pictures.current += 1;
    if (pictures.current === 2) {
      setCovered(true);
    }
  }, []);

  useEffect(() => {
    const limit = setTimeout(() => setCovered(true), PICTURE_LIMIT_MS);
    return () => clearTimeout(limit);
  }, []);

  useEffect(() => {
    if (covered) {
      latest.current.onCovered();
    }
  }, [covered]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion, () =>
      setReduceMotion(false),
    );
  }, []);

  useEffect(() => {
    if (reduceMotion === null || !ready) {
      return;
    }
    const drawing = Animated.sequence([
      Animated.timing(draw, {
        toValue: 1,
        duration: reduceMotion ? 0 : DRAW_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(HOLD_MS),
    ]);
    drawing.start(({ finished }) => finished && setDrawn(true));
    return () => drawing.stop();
  }, [draw, ready, reduceMotion]);

  useEffect(() => {
    if (!drawn || !ready) {
      return;
    }
    const opening = Animated.timing(open, {
      toValue: 1,
      duration: reduceMotion ? FADE_MS : OPEN_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    opening.start(({ finished }) => finished && latest.current.onDone());
    return () => opening.stop();
  }, [drawn, open, ready, reduceMotion]);

  const skip = useCallback(() => setDrawn(true), []);

  const half = PixelRatio.roundToNearestPixel(width / 2);
  const ground = covered && styles.ground;
  const slide = (to: number) =>
    reduceMotion
      ? []
      : [
          {
            translateX: open.interpolate({
              inputRange: [0, 1],
              outputRange: [0, to],
            }),
          },
        ];
  const edge = {
    opacity: open.interpolate({
      inputRange: [0, 0.05],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
  };
  const fade = reduceMotion
    ? { opacity: open.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }
    : null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]}>
      <Pressable
        accessibilityLabel="Vault is opening. Skip"
        accessibilityRole="button"
        style={StyleSheet.absoluteFill}
        onPress={skip}
      >
        <Animated.View
          style={[
            styles.door,
            ground,
            { width: half, transform: slide(-half) },
          ]}
        >
          <Sheet
            draw={draw}
            width={width}
            left={0}
            covered={covered}
            onLoaded={pictureLoaded}
          />
          <Animated.View style={[styles.edge, styles.edgeRight, edge]} />
        </Animated.View>
        <Animated.View
          style={[
            styles.door,
            ground,
            { left: half, width: width - half, transform: slide(width - half) },
          ]}
        >
          <Sheet
            draw={draw}
            width={width}
            left={-half}
            covered={covered}
            onLoaded={pictureLoaded}
          />
          <Animated.View style={[styles.edge, styles.edgeLeft, edge]} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

interface SheetProps {
  draw: Animated.Value;
  width: number;
  left: number;
  /** See-through until then. */
  covered: boolean;
  onLoaded: () => void;
}

/** The whole drawing. Each door shows its own half of one. */
function Sheet({ draw, width, left, covered, onLoaded }: SheetProps) {
  /** Progress of one part of the drawing, between two moments of it. */
  const during = (from: number, to: number, start = 0) =>
    draw.interpolate({
      inputRange: [from, to],
      outputRange: [start, 1],
      extrapolate: 'clamp',
    });
  const ground = covered && styles.ground;
  const across = { transform: [{ scaleX: during(0, 0.7) }] };
  const down = { transform: [{ scaleY: during(0, 0.7) }] };
  const frameAcross = { transform: [{ scaleX: during(0.2, 0.85) }] };
  const frameDown = { transform: [{ scaleY: during(0.2, 0.85) }] };
  const marks = { opacity: during(0.8, 1) };

  return (
    <View style={[styles.sheet, { width, left }]}>
      <Animated.View style={[styles.axisDown, down]} />
      <Animated.View style={[styles.axisAcross, across]} />

      <View style={[styles.frame, ground]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: during(0.35, 1) }]}
        >
          <Hatch />
        </Animated.View>
        <Animated.View style={[styles.lineAcross, styles.top, frameAcross]} />
        <Animated.View
          style={[styles.lineAcross, styles.bottom, frameAcross]}
        />
        <Animated.View style={[styles.lineDown, styles.left, frameDown]} />
        <Animated.View style={[styles.lineDown, styles.right, frameDown]} />
        {[styles.tl, styles.tr, styles.bl, styles.br].map((corner, i) => (
          <Animated.View key={i} style={[styles.mark, corner, marks]}>
            <View style={styles.markDown} />
            <View style={styles.markAcross} />
          </Animated.View>
        ))}
        <Animated.View
          style={{ transform: [{ scale: during(0, 1, LAUNCH_SCALE) }] }}
        >
          <Image
            source={require('../../assets/images/splash-vault.png')}
            fadeDuration={0}
            onLoadEnd={onLoaded}
            style={VAULT}
          />
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.words,
          {
            opacity: during(0.45, 0.9),
            transform: [
              {
                translateY: draw.interpolate({
                  inputRange: [0.45, 1],
                  outputRange: [8, 0],
                  extrapolate: 'clamp',
                }),
              },
            ],
          },
        ]}
      >
        <Txt style={styles.title}>VAULT</Txt>
        <Txt style={styles.kicker}>PERSONAL & FAMILY DOCUMENTS</Txt>
      </Animated.View>
    </View>
  );
}

const MARK_OFFSET = -(MARK - 1) / 2;
const axis = {
  position: 'absolute',
  backgroundColor: colors.accent700,
} as const;
const line = {
  position: 'absolute',
  backgroundColor: colors.onDarkBorder,
} as const;

const styles = StyleSheet.create({
  door: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  ground: { backgroundColor: colors.accent900 },
  edge: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.accent400,
  },
  edgeLeft: { left: 0 },
  edgeRight: { right: 0 },
  sheet: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  axisDown: { ...axis, top: 0, bottom: 0, left: '50%', width: 1 },
  axisAcross: { ...axis, left: 0, right: 0, top: '50%', height: 1 },
  frame: { ...FRAME, alignItems: 'center', justifyContent: 'center' },
  lineAcross: { ...line, left: 0, right: 0, height: 1 },
  lineDown: { ...line, top: 0, bottom: 0, width: 1 },
  top: { top: 0 },
  bottom: { bottom: 0 },
  left: { left: 0 },
  right: { right: 0 },
  mark: { position: 'absolute', width: MARK, height: MARK },
  tl: { top: MARK_OFFSET, left: MARK_OFFSET },
  tr: { top: MARK_OFFSET, right: MARK_OFFSET },
  bl: { bottom: MARK_OFFSET, left: MARK_OFFSET },
  br: { bottom: MARK_OFFSET, right: MARK_OFFSET },
  markDown: {
    position: 'absolute',
    left: (MARK - 1) / 2,
    width: 1,
    height: MARK,
    backgroundColor: colors.accent400,
  },
  markAcross: {
    position: 'absolute',
    top: (MARK - 1) / 2,
    width: MARK,
    height: 1,
    backgroundColor: colors.accent400,
  },
  words: {
    position: 'absolute',
    top: '50%',
    marginTop: FRAME.height / 2 + 24,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    // Interrupts the centre line, as lettering does on a drawing.
    backgroundColor: colors.accent900,
  },
  title: cond(44, { color: colors.onDark, height: 1.05 }),
  kicker: {
    ...mono(10, { color: colors.onDark, tracking: 0.14, height: 1.55 }),
    marginTop: 4,
    opacity: 0.7,
  },
});

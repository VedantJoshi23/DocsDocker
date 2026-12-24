import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, cond, space } from '../theme';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

type Variant = 'primary' | 'secondary' | 'ghost' | 'onDark';

interface FaceProps {
  label: string;
  variant: Variant;
  pressed?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Looks like a button but is not one: for use inside a tappable row. */
export function ButtonFace({
  label,
  variant,
  pressed = false,
  size = 14,
  style,
}: FaceProps) {
  return (
    <View
      style={[
        styles.face,
        faces[variant],
        pressed && pressedFaces[variant],
        style,
      ]}
    >
      <Txt style={cond(size, { color: labelColors[variant] })}>{label}</Txt>
    </View>
  );
}

interface ButtonProps extends Omit<FaceProps, 'pressed'> {
  onPress: () => void;
  n?: number | null;
  accessibilityLabel?: string;
}

export function Button({
  onPress,
  n = null,
  accessibilityLabel,
  style,
  ...face
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? face.label}
      onPress={onPress}
    >
      {({ pressed }) => (
        <>
          {n !== null && <NumberBadge n={n} placement="corner" />}
          <ButtonFace
            {...face}
            pressed={pressed}
            style={[styles.target, style]}
          />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  target: { minHeight: space.minTarget, minWidth: space.minTarget },
});

const faces = StyleSheet.create({
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  secondary: { borderColor: colors.divider },
  ghost: { borderColor: 'transparent' },
  onDark: { borderColor: colors.onDarkBorder },
});

const pressedFaces = StyleSheet.create({
  primary: { backgroundColor: colors.accent700 },
  secondary: { backgroundColor: colors.accent200 },
  ghost: { backgroundColor: colors.accent200 },
  onDark: { backgroundColor: colors.accent800 },
});

const labelColors: Record<Variant, string> = {
  primary: colors.bg,
  secondary: colors.text,
  ghost: colors.accent700,
  onDark: colors.onDark,
};

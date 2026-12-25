import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  type ImageSourcePropType,
} from 'react-native';
import { colors, space } from '../theme';
import { NumberBadge } from './NumberBadge';

interface Props {
  icon: ImageSourcePropType;
  /** For screen readers: there are no words on the button. */
  label: string;
  n: number | null;
  onPress: () => void;
}

/** Square button that lies on a map. */
export function MapButton({ icon, label, n, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Image source={icon} style={styles.icon} />
      <NumberBadge n={n} placement="corner" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: space.minTarget,
    height: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.bg,
  },
  pressed: { backgroundColor: colors.accent200 },
  icon: { width: 24, height: 24, tintColor: colors.accent900 },
});

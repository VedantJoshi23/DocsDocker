import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CornerMarks } from '../../components/BlueprintBox';
import { ButtonFace } from '../../components/Button';
import { NumberBadge } from '../../components/NumberBadge';
import { Txt } from '../../components/Txt';
import { copy } from '../../data/vault';
import { body, colors, cond } from '../../theme';

interface Props {
  n: number | null;
  onPress: () => void;
}

export function EmergencyBanner({ n, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        n !== null && styles.numbered,
        pressed && styles.pressed,
      ]}
    >
      <NumberBadge n={n} placement="corner" />
      <View style={styles.text}>
        <Txt style={cond(18)}>Emergency profile</Txt>
        <Txt style={styles.sub}>{copy.emergencyBannerSub}</Txt>
      </View>
      <ButtonFace label="OPEN" variant="primary" style={styles.open} />
      <CornerMarks />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.accent100,
  },
  /** Clears the corner badge, which would otherwise cover the title. */
  numbered: { paddingLeft: 28 },
  pressed: { backgroundColor: colors.accent200 },
  text: { flex: 1 },
  sub: body(12.5, { color: colors.accent800, height: 1.2 }),
  open: { paddingVertical: 10, paddingHorizontal: 14 },
});

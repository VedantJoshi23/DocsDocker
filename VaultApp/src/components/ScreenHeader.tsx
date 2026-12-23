import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNumbersVisible } from '../number-access';
import { colors, cond, mono, space } from '../theme';
import { Button } from './Button';
import { Txt } from './Txt';

interface Props {
  title: string;
  titleSize?: number;
  meta: string;
  onBack: () => void;
}

/** Light header: back button, title, mono meta line. */
export function ScreenHeader({ title, titleSize = 22, meta, onBack }: Props) {
  const { top } = useSafeAreaInsets();
  const numbersVisible = useNumbersVisible();
  return (
    <View style={[styles.header, { paddingTop: top + 14 }]}>
      <Button
        label={numbersVisible ? '← 0' : '←'}
        accessibilityLabel="Back"
        variant="secondary"
        onPress={onBack}
      />
      <View style={styles.text}>
        <Txt
          accessibilityRole="header"
          style={cond(titleSize, { height: 1.1 })}
        >
          {title}
        </Txt>
        <Txt accessibilityLiveRegion="polite" style={styles.meta}>
          {meta}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.screenX,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  text: { flex: 1 },
  meta: mono(10.5, { color: colors.ink55, height: 1.55 }),
});

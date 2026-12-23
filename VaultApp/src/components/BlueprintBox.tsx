import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme';

const MARK = 9;
/** Centres each mark on the 1px border (offsets are from inside it). */
const OFFSET = -(MARK + 1) / 2;

/** The four "+" registration marks. The parent supplies the 1px border. */
export function CornerMarks() {
  return (
    <>
      {[styles.tl, styles.tr, styles.bl, styles.br].map((corner, i) => (
        <View key={i} pointerEvents="none" style={[styles.mark, corner]}>
          <View style={styles.vertical} />
          <View style={styles.horizontal} />
        </View>
      ))}
    </>
  );
}

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Hairline frame, square, no fill, with registration marks at the corners. */
export function BlueprintBox({ children, style }: Props) {
  return (
    <View style={[styles.box, style]}>
      {children}
      <CornerMarks />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.divider, padding: 14 },
  mark: { position: 'absolute', width: MARK, height: MARK },
  tl: { top: OFFSET, left: OFFSET },
  tr: { top: OFFSET, right: OFFSET },
  bl: { bottom: OFFSET, left: OFFSET },
  br: { bottom: OFFSET, right: OFFSET },
  vertical: {
    position: 'absolute',
    left: (MARK - 1) / 2,
    width: 1,
    height: MARK,
    backgroundColor: colors.accent,
  },
  horizontal: {
    position: 'absolute',
    top: (MARK - 1) / 2,
    width: MARK,
    height: 1,
    backgroundColor: colors.accent,
  },
});

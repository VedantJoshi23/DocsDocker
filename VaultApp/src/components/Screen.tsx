import React, { type ReactNode, type Ref } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

interface Props {
  /** Match the header: accent900 under a dark header, else the ground. */
  statusBarColor?: string;
  scrollRef?: Ref<ScrollViewInstance>;
  onScroll?: (offset: number) => void;
  onViewportHeight?: (height: number) => void;
  children: ReactNode;
}

/** Single scrolling column; the header scrolls with the content. */
export function Screen({
  statusBarColor = colors.bg,
  scrollRef,
  onScroll,
  onViewportHeight,
  children,
}: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        scrollEventThrottle={16}
        onScroll={e => onScroll?.(e.nativeEvent.contentOffset.y)}
        onLayout={e => onViewportHeight?.(e.nativeEvent.layout.height)}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {/* Keeps the status bar legible once the header scrolls away. */}
      <View
        style={[
          styles.statusBar,
          { height: top, backgroundColor: statusBarColor },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
});

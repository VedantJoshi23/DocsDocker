import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { BlueprintBox } from '../components/BlueprintBox';
import { Txt } from '../components/Txt';
import type { Page } from '../native/NativeVaultFiles';
import { body, colors } from '../theme';

interface Props {
  page: Page | null;
  height: number;
  /** Shown while there is no picture. */
  text: string;
  /** For screen readers. */
  label: string;
}

/** A page fitted into a frame. */
export function PageImage({ page, height, text, label }: Props) {
  return (
    <BlueprintBox style={[styles.frame, { height }]}>
      {page ? (
        <Image
          accessible
          accessibilityLabel={label}
          source={{ uri: page.uri }}
          resizeMode="contain"
          fadeDuration={0}
          style={styles.page}
        />
      ) : (
        <Txt accessibilityLiveRegion="polite" style={styles.text}>
          {text}
        </Txt>
      )}
    </BlueprintBox>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  page: { width: '100%', height: '100%' },
  text: { ...body(16, { color: colors.ink60 }), textAlign: 'center' },
});

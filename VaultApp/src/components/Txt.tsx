import React from 'react';
import { Text, type TextProps } from 'react-native';

/** Honours the system text scale up to the design's 1.3x ceiling. */
export function Txt(props: TextProps) {
  return <Text maxFontSizeMultiplier={1.3} {...props} />;
}

import React from 'react';
import { eyebrow } from '../theme';
import { Txt } from './Txt';

export function SectionEyebrow({ children }: { children: string }) {
  return (
    <Txt accessibilityRole="header" style={eyebrow}>
      {children}
    </Txt>
  );
}

import type { TextStyle } from 'react-native';
import { colors } from './tokens';

/** Names match both the bundled file names (Android) and PostScript names (iOS). */
const fonts = {
  cond: 'BarlowCondensed-SemiBold',
  body: 'Barlow-Regular',
  bodyStrong: 'Barlow-SemiBold',
  mono: 'IBMPlexMono-Regular',
  monoMedium: 'IBMPlexMono-Medium',
} as const;

const base = { includeFontPadding: false } as const;

interface CondOptions {
  color?: string;
  height?: number;
}

/**
 * Barlow Condensed 600 — headings, titles, numerals, button labels. The font needs
 * a height of 1.2: with less, Android cuts off the bottom of g, p and y.
 */
export function cond(
  size: number,
  { color = colors.text, height = 1.2 }: CondOptions = {},
): TextStyle {
  return {
    ...base,
    fontFamily: fonts.cond,
    fontSize: size,
    lineHeight: size * height,
    letterSpacing: -0.01 * size,
    color,
  };
}

interface BodyOptions {
  color?: string;
  height?: number;
  strong?: boolean;
}

export function body(
  size: number,
  { color = colors.text, height = 1.45, strong = false }: BodyOptions = {},
): TextStyle {
  return {
    ...base,
    fontFamily: strong ? fonts.bodyStrong : fonts.body,
    fontSize: size,
    lineHeight: size * height,
    color,
  };
}

interface MonoOptions {
  color?: string;
  height?: number;
  tracking?: number;
  medium?: boolean;
}

/** IBM Plex Mono — labels, metadata, numbers. Tracking is in em. */
export function mono(
  size: number,
  {
    color = colors.text,
    height = 1.45,
    tracking = 0.04,
    medium = false,
  }: MonoOptions = {},
): TextStyle {
  return {
    ...base,
    fontFamily: medium ? fonts.monoMedium : fonts.mono,
    fontSize: size,
    lineHeight: size * height,
    letterSpacing: tracking * size,
    color,
  };
}

export const eyebrow: TextStyle = {
  ...mono(10, { color: colors.ink50, tracking: 0.14, medium: true }),
  textTransform: 'uppercase',
};

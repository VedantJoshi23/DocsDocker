/** Industry design system — ported from the handoff's theme.dart. */
export const colors = {
  bg: '#f2f2f3',
  surface: '#e9e9ea',
  text: '#1d1f20',
  accent: '#5980a6',
  accent100: '#eef6ff',
  accent200: '#d6ebff',
  accent400: '#94bce3',
  accent600: '#597ea3',
  accent700: '#416180',
  accent800: '#2c455d',
  accent900: '#1d2d3d',
  neutral100: '#f5f5f8',
  neutral800: '#424244',
  /** 1px hairline used for every border and rule. */
  divider: 'rgba(29,31,32,0.16)',
  ink45: 'rgba(29,31,32,0.45)',
  ink50: 'rgba(29,31,32,0.5)',
  ink55: 'rgba(29,31,32,0.55)',
  ink60: 'rgba(29,31,32,0.6)',
  /** Ink on the dark accent900 headers. */
  onDark: '#f2f2f3',
  onDarkBorder: 'rgba(242,242,243,0.45)',
  /** Diagonal fill on placeholder figures. */
  hatch: 'rgba(89,128,166,0.16)',
  mapGrid: 'rgba(29,31,32,0.1)',
  progressTrack: 'rgba(89,128,166,0.25)',
} as const;

export const space = {
  screenX: 16,
  onboardX: 18,
  section: 16,
  gridGap: 10,
  tileGap: 8,
  minTarget: 44,
} as const;

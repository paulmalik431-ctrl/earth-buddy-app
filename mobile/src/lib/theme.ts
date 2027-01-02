// ECO design tokens. Brand colours come from the ECO logo: navy, green, lime, teal.
export const colors = {
  navy: '#010a1c',
  raised: '#0b1a2b',
  raisedDeep: '#12261f',
  // Deep forest surface for the places where things grow (Daily earn, your trees).
  forest: '#06231f',
  forestLine: '#0f3a33',
  ink: '#f2f7ee',
  muted: '#a7b5ae',
  faint: '#6f8179',
  line: '#1f3040',
  lineStrong: '#6b8796',
  lime: '#a5dc59',
  green: '#32a83e',
  leafDeep: '#1d7a33',
  teal: '#06735e',
  soil: '#2b2118',
  soilLight: '#4a3826',
  success: '#46c255',
  warning: '#fbbf24',
  danger: '#fb923c',
  ice: '#8fd3ff',
} as const;

export const fonts = {
  display: 'Montserrat_800ExtraBold',
  displayBold: 'Montserrat_700Bold',
  displaySemi: 'Montserrat_600SemiBold',
  body: 'NunitoSans_400Regular',
  bodySemi: 'NunitoSans_600SemiBold',
  bodyBold: 'NunitoSans_700Bold',
} as const;

/** Digits that keep their width, so a counting number never jitters. */
export const tabular = { fontVariant: ['tabular-nums' as const] };

export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

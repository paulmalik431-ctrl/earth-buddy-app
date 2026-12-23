// ECO design system tokens (dark theme), from the ECO brand system.
export const colors = {
  navy: '#010a1c',
  raised: '#0b1a2b',
  raisedDeep: '#12261f',
  ink: '#f2f7ee',
  muted: '#a7b5ae',
  line: '#1f3040',
  lineStrong: '#6b8796',
  lime: '#a5dc59',
  green: '#32a83e',
  teal: '#06735e',
  success: '#46c255',
  warning: '#fbbf24',
  danger: '#fb923c',
} as const;

export const fonts = {
  display: 'Montserrat_800ExtraBold',
  displayBold: 'Montserrat_700Bold',
  body: 'NunitoSans_400Regular',
  bodySemi: 'NunitoSans_600SemiBold',
  bodyBold: 'NunitoSans_700Bold',
  mono: 'IBMPlexMono_500Medium',
} as const;

export const radius = { sm: 6, md: 12, lg: 16, xl: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

// ECO design system tokens: clean light theme (white surfaces, one accent), brand colours from the
// confirmed ECO logo (navy 010A1C, green 32A83E, lime A5DC59, teal 06735E).
// Token names are roles kept from the first theme: `navy` = page background and text on the accent,
// `ink` = main text, `lime` = the accent (buttons, links, highlights).
export const colors = {
  navy: '#ffffff', // page background; text/icons on accent fills
  raised: '#f0f2f5', // cards, inputs
  raisedDeep: '#e6f2ee', // tinted card (teal 06735E at low opacity on white)
  ink: '#010a1c', // brand navy: main text
  muted: '#65676b', // secondary text
  line: '#e4e6eb', // hairlines, inactive dots
  lineStrong: '#ced0d4', // input borders
  lime: '#06735e', // accent: brand teal, 5.8:1 on white
  green: '#32a83e', // brand green: decorative only (too light for text on white)
  teal: '#06735e',
  success: '#1e7f34',
  warning: '#b45309',
  danger: '#c2410c',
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

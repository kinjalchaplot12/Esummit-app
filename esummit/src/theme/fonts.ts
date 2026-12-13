/**
 * Typography tokens (Redesign v2, ui-redesign-v2-spec.md §2).
 * Big Shoulders → display: titles, times, countdowns, prices, the ticket.
 * Hanken Grotesk → body copy. Loaded in app/_layout.tsx via @expo-google-fonts.
 * Sentence case everywhere; no letterSpacing on labels.
 */

import type { TextStyle } from 'react-native';

export const fontFamily = {
  // Display and numbers (Big Shoulders)
  display: 'BigShoulders_800ExtraBold',
  displayBold: 'BigShoulders_700Bold',
  displaySemiBold: 'BigShoulders_600SemiBold',
  // Body (Hanken Grotesk)
  body: 'HankenGrotesk_400Regular',
  bodyMedium: 'HankenGrotesk_500Medium',
  bodySemiBold: 'HankenGrotesk_600SemiBold',
  bodyBold: 'HankenGrotesk_700Bold',

  /** @deprecated, remove in cleanup → displayBold */
  heading: 'BigShoulders_700Bold',
  /** @deprecated, remove in cleanup → displaySemiBold */
  headingSemiBold: 'BigShoulders_600SemiBold',
  /** @deprecated, remove in cleanup → displaySemiBold */
  headingMedium: 'BigShoulders_600SemiBold',
} as const;

export const fontSize = {
  xxs: 11,
  xs: 12,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
} as const;

export const lineHeight = {
  tight: 1.2,
  normal: 1.5,
} as const;

const nums: TextStyle['fontVariant'] = ['tabular-nums'];

/** Type roles from the spec's table. Add `color` where used. */
export const typography = {
  homeTitle: { fontFamily: fontFamily.display, fontSize: 58, lineHeight: 55 },
  screenTitle: { fontFamily: fontFamily.display, fontSize: 46, lineHeight: 46 },
  onboardingTitle: { fontFamily: fontFamily.display, fontSize: 48, lineHeight: 46 },
  ticketTier: { fontFamily: fontFamily.display, fontSize: 44, lineHeight: 42 },
  price: { fontFamily: fontFamily.display, fontSize: 40, lineHeight: 36, fontVariant: nums },
  eventTitle: { fontFamily: fontFamily.display, fontSize: 34, lineHeight: 35 },
  countdown: { fontFamily: fontFamily.display, fontSize: 34, lineHeight: 34, fontVariant: nums },
  sectionTitle: { fontFamily: fontFamily.displayBold, fontSize: 26, lineHeight: 26 },
  scheduleTime: { fontFamily: fontFamily.displayBold, fontSize: 23, lineHeight: 23, fontVariant: nums },
  cardTime: { fontFamily: fontFamily.displayBold, fontSize: 19, lineHeight: 19, fontVariant: nums },
  body: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 22 },
  secondary: { fontFamily: fontFamily.body, fontSize: 13.5, lineHeight: 19 },
  tabLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 11, lineHeight: 14 },
} as const satisfies Record<string, TextStyle>;

/** Lucide stroke widths: everywhere, and the active tab icon. */
export const iconStroke = 1.75;
export const iconStrokeActive = 2.25;

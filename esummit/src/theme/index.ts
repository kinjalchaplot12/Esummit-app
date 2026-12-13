/**
 * E-Summit design system — single entry point. Screens import from `src/theme` only.
 *
 *   colors.ts   palette, semantic colors, pass gradient
 *   fonts.ts    Space Grotesk (headings, numbers) + Inter (body)
 *   spacing.ts  4pt spacing scale, touch target, tab bar geometry
 *   radius.ts   card / input / pill radii
 */

export { colors, palette, passGradient, googleColors, cardScrim } from './colors';
export { fontFamily, fontSize, lineHeight } from './fonts';
export { spacing, screenPadding, minTouchTarget, tabBar } from './spacing';
export { radius } from './radius';

import { palette } from './colors';

export const durations = {
  fast: 150,
  normal: 250,
} as const;

export const shadow = {
  shadowColor: palette.black,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.45,
  shadowRadius: 20,
  elevation: 10,
} as const;

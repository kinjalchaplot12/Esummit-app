/**
 * E-Summit design system (Redesign v2) — single entry point. Screens import from `src/theme` only.
 *
 *   colors.ts   palette, semantic colours, glass, tactile, placeholder tones, ticket, spotlight
 *   fonts.ts    Big Shoulders (display, numbers) + Hanken Grotesk (body), type roles, icon strokes
 *   spacing.ts  4pt spacing scale, touch target, tab bar geometry
 *   radius.ts   radius hierarchy
 *   responsive.ts  useScreen(): narrow / short screens, fitting fixed-size pieces
 *
 * Rules for every screen (ui-redesign-v2-spec.md):
 *   - Sentence case everywhere. No ALL-CAPS labels, no letterSpacing on labels.
 *   - No " · " separators in text, no "→" in button labels.
 *   - Icons are lucide-react-native with strokeWidth iconStroke. List icons are bare
 *     (no tinted circle behind them).
 *   - Glass only on things that float over content. TactileButton only for the single
 *     main action of a screen. Content sits on flat surface fills.
 *   - Hex values only in src/theme.
 */

export {
  colors,
  palette,
  glass,
  tactile,
  placeholderTones,
  placeholderTone,
  ticketGradient,
  ticket,
  spotlight,
  googleColors,
  registrationCard,
  tints,
} from './colors';
export { fontFamily, fontSize, lineHeight, typography, iconStroke, iconStrokeActive } from './fonts';
export { spacing, screenPadding, minTouchTarget, tabBar } from './spacing';
export { radius } from './radius';

import { palette } from './colors';

export const durations = {
  fast: 150,
  normal: 250,
} as const;

export const shadow = {
  shadowColor: palette.ink,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.45,
  shadowRadius: 20,
  elevation: 10,
} as const;
export { useScreen, fitSize, NARROW_WIDTH, SHORT_HEIGHT } from './responsive';

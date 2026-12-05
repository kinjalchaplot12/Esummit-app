/**
 * Color tokens — the ONLY place hex values may appear.
 * Screens and components import `colors` from `src/theme`, never raw hex.
 */

export const palette = {
  black: '#07040B',
  card: '#150C20',
  cardBorder: '#2B1C3B',
  surfaceAlt: '#22152F',
  rebeccaPurple: '#65279C',
  indigoInk: '#3D1269',
  lavender: '#D8D2DC',
  brightSnow: '#FAFAFA',
  muted: '#A89DB3',
  mint: '#7EE2A8',
  rose: '#FF9B9B',
  amber: '#FFC46B',
} as const;

export const colors = {
  // Surfaces
  background: palette.black,
  card: palette.card,
  cardBorder: palette.cardBorder,
  /** Icon buttons, inner boxes inside cards. */
  surfaceAlt: palette.surfaceAlt,

  // Brand
  /** Buttons, active tab, selected states, countdown card, map pins. */
  primary: palette.rebeccaPurple,
  /** Image placeholders, decorative circles, pass gradient end. */
  secondary: palette.indigoInk,
  /** Tags, badges, avatars, prize pool box, highlighted text. */
  accent: palette.lavender,

  // Text
  text: palette.brightSnow,
  textMuted: palette.muted,
  /** Text on primary / secondary fills. */
  onPrimary: palette.brightSnow,
  /** Text on Lavender (accent) — always the background black. */
  onAccent: palette.black,
  /** Text on white buttons. */
  onWhite: palette.black,
  /** "White" fills (logo box, white buttons) use Bright Snow so they stay on-palette. */
  white: palette.brightSnow,

  // Status
  /** LIVE / Active / valid scan. */
  success: palette.mint,
  /** Logout / invalid scan / form errors. */
  danger: palette.rose,
  /** Already-checked-in scan, caution states. */
  warning: palette.amber,

  // Utility
  overlay: 'rgba(7, 4, 11, 0.6)',
  /** Dimmed camera area around the scanner window. */
  scanOverlay: 'rgba(7, 4, 11, 0.72)',
  /** Dark translucent pills / buttons laid over images (category badge, banner buttons). */
  glassDark: 'rgba(7, 4, 11, 0.55)',
  /** Rose tint behind the icon on error states. */
  dangerTint: 'rgba(255, 155, 155, 0.12)',
  /** Lavender tint boxes behind menu icons (Profile). */
  accentTint: 'rgba(216, 210, 220, 0.12)',
  /** Faint decorative circles on image placeholders. */
  faintCircle: 'rgba(216, 210, 220, 0.08)',
  /** Secondary text and the dashed divider on the pass gradient. */
  passMuted: 'rgba(250, 250, 250, 0.72)',
  passDivider: 'rgba(250, 250, 250, 0.35)',
  transparent: 'transparent',
} as const;

/** Bottom scrim on image cards so white text stays readable. */
export const cardScrim = {
  colors: ['rgba(7, 4, 11, 0)', 'rgba(7, 4, 11, 0.55)', 'rgba(7, 4, 11, 0.92)'] as const,
  locations: [0.3, 0.6, 1] as const,
} as const;

/** Pass card gradient: primary → secondary at 135deg (top-left → bottom-right). */
export const passGradient = {
  colors: [palette.rebeccaPurple, palette.indigoInk] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

/** Google "G" mark — colours fixed by Google's sign-in branding guidelines. */
export const googleColors = {
  red: '#EA4335',
  blue: '#4285F4',
  yellow: '#FBBC05',
  green: '#34A853',
} as const;

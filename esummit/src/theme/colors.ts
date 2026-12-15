/**
 * Color tokens (Redesign v2, ui-redesign-v2-spec.md §2) — the ONLY place hex values may appear.
 * Screens and components import from `src/theme`, never raw hex.
 */

export const palette = {
  ink: '#07040B', // background
  night: '#0E0817', // hero / stage surface
  plum: '#171026', // content surfaces (lists, cards, inputs)
  aubergine: '#22163A', // raised surface: secondary buttons, icon wells
  line: '#241A36', // dividers inside surfaces
  indigo: '#3D1269', // Indigo Ink: ticket, placeholders
  violet: '#4E1A80', // mid shade: ticket gradient, placeholders
  rebecca: '#65279C', // Rebecca Purple: primary actions
  orchid: '#8C4FD0', // top-lit highlight of tactile buttons, spotlight, tab glow
  lilac: '#B9A3DE', // accent text, links, times, prices
  lavender: '#D8D2DC', // icons, selected states, avatar fill
  snow: '#FAFAFA',
} as const;

export const colors = {
  background: palette.ink,
  stage: palette.night,
  surface: palette.plum,
  /** Quiet neutral cards for the Profile screen. */
  profileSurface: '#1A1A1A',
  profileBorder: '#2A2A2A',
  /** A step darker than surface: long lists that sit on the page (Campus places). */
  surfaceDim: '#120C1E',
  surfaceRaised: palette.aubergine,
  divider: palette.line,
  primary: palette.rebecca,
  accent: palette.lavender,
  accentText: palette.lilac,
  text: palette.snow,
  textSecondary: '#C2B8CE',
  textTertiary: '#8F84A3',
  textDisabled: '#7D7292',
  chevron: '#5E5374',
  success: '#7EE2A8',
  danger: '#FF9B9B',
  warning: '#FFC46B',
  /** Text on lavender. */
  onAccent: palette.aubergine,
  /** Text on white surfaces (sponsor logo tiles, the ticket stub). */
  onLight: palette.ink,

  // Utility (not colours of their own)
  overlay: 'rgba(7, 4, 11, 0.6)',
  /** Dimmed camera area around the scanner window. */
  scanOverlay: 'rgba(7, 4, 11, 0.72)',
  /** Countdown bar inside the Home stage: ink at 45%. */
  inkVeil: 'rgba(7, 4, 11, 0.45)',
  transparent: 'transparent',

} as const;

/** 14% fills of the status colours, behind status text (badges). */
export const tints = {
  success: 'rgba(126, 226, 168, 0.14)',
  danger: 'rgba(255, 155, 155, 0.14)',
  warning: 'rgba(255, 196, 107, 0.14)',
} as const;

/** Liquid glass: only for layers that float over content (tab bar, sheets, plates over photos). */
export const glass = {
  tint: 'rgba(23,16,38,0.58)', // over posters/photos
  tintBar: 'rgba(14,8,23,0.72)', // tab bar / action dock
  tintSheet: 'rgba(23,16,38,0.86)', // bottom sheets
  border: 'rgba(216,210,220,0.14)',
  highlight: 'rgba(255,255,255,0.08)', // 1px top inner line
  blurIntensity: 40, // expo-blur intensity (~18px)
  fallback: 'rgba(14,8,23,0.94)', // when blur is unavailable / reduce transparency
} as const;

/** Tactile, soft-skeuo primary button. */
export const tactile = {
  gradient: ['#8C4FD0', '#65279C', '#55208A'] as const, // locations [0, 0.55, 1], top to bottom
  locations: [0, 0.55, 1] as const,
  highlight: 'rgba(255,255,255,0.35)', // 1px top border
  shade: 'rgba(0,0,0,0.25)', // 2px bottom inner shade
  shadow: {
    shadowColor: '#65279C',
    shadowOpacity: 0.8,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;

export const placeholderTones = ['#3D1269', '#2A0D4A', '#4E1A80', '#22163A'] as const;

/** A stable placeholder tone for an id or index, so an item always gets the same colour. */
export function placeholderTone(seed: string | number = 0): string {
  if (typeof seed === 'number') return placeholderTones[Math.abs(seed) % placeholderTones.length];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return placeholderTones[Math.abs(h) % placeholderTones.length];
}

export const ticketGradient = ['#4E1A80', '#3D1269', '#2A0D4A'] as const; // 160deg

/** The pass ticket: text on the gradient, the holographic sheen, the perforation and the stub. */
export const ticket = {
  summit: 'rgba(250, 250, 250, 0.78)',
  label: 'rgba(250, 250, 250, 0.7)',
  /** transparent → lilac 18% → white 28% → mint 14% → transparent */
  sheen: [
    'rgba(185, 163, 222, 0)',
    'rgba(185, 163, 222, 0.18)',
    'rgba(255, 255, 255, 0.28)',
    'rgba(126, 226, 168, 0.14)',
    'rgba(126, 226, 168, 0)',
  ] as const,
  perforation: 'rgba(61, 18, 105, 0.35)',
  stub: palette.snow,
  ink: palette.ink,
  note: '#5E5374',
} as const;

/** Event page registration card: vertical gradient into surface, with a violet ring. */
export const registrationCard = {
  gradient: ['#1E1433', palette.plum] as const,
  ring: 'rgba(78, 26, 128, 0.7)',
} as const;

/** Radial wash from the top centre of the Home stage, Login hero and onboarding window. */
export const spotlight = { color: palette.orchid, opacity: 0.42 } as const;

/** Google "G" mark — colours fixed by Google's sign-in branding guidelines. */
export const googleColors = {
  red: '#EA4335',
  blue: '#4285F4',
  yellow: '#FBBC05',
  green: '#34A853',
} as const;

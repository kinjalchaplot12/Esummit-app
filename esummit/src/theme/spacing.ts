/** Spacing scale (4pt grid). Keys are multiples of 4. */
export const spacing = {
  '0': 0,
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
  '16': 64,
} as const;

/** Horizontal padding for main screens. */
export const screenPadding = spacing['5'];

/** Minimum touch target size. */
export const minTouchTarget = 44;

/** Tab bar docked to the bottom edge; the phone's bottom safe area is added on top of this. */
export const tabBar = {
  height: 64,
} as const;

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

/** Floating tab bar: 12px from the sides, 20px from the bottom. */
export const tabBar = {
  height: 68,
  sideInset: 12,
  bottomInset: 20,
} as const;

/** Bottom padding scrollable tab screens need so content clears the floating bar. */
export const tabBarClearance = tabBar.height + tabBar.bottomInset + spacing['6'];

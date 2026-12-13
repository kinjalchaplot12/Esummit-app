/**
 * Corner radii: a hierarchy, not one value (ui-redesign-v2-spec.md §2).
 * ticket 26 · stage bottom 32 · sheets 28 · tab bar top 24 · large cards 24 · cards 20 ·
 * lists 18 · tiles 16 · inputs 16 · small chips 10 · buttons and pills 9999.
 */
export const radius = {
  ticket: 26,
  stage: 32,
  sheet: 28,
  tabBar: 24,
  cardLg: 24,
  card: 20,
  list: 18,
  tile: 16,
  input: 16,
  chip: 10,
  pill: 9999,
  // Older keys, still used by screens.
  sm: 8,
  md: 12,
} as const;

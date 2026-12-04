/**
 * Chip — selectable filter pill (category filters, venue types).
 *   tone="primary"  selected = Rebecca Purple fill, white text (default)
 *   tone="white"    selected = white fill, dark text (Speakers filters)
 */

import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../theme';
import { PressableScale } from './PressableScale';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  tone?: 'primary' | 'white';
}

export function Chip({ label, selected = false, onPress, icon, tone = 'primary' }: ChipProps) {
  const selectedFg = tone === 'white' ? colors.onWhite : colors.onPrimary;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ top: 3, bottom: 3 }}
      style={[styles.chip, selected && (tone === 'white' ? styles.selectedWhite : styles.selected)]}
    >
      {icon}
      <Text style={[styles.label, { color: selected ? selectedFg : colors.textMuted }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['1'],
    height: minTouchTarget - 6, // + 3px hitSlop each side = 44
    paddingHorizontal: spacing['4'],
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  selectedWhite: { backgroundColor: colors.white, borderColor: colors.white },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm },
});

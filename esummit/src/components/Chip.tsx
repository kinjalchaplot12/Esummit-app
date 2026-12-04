/** Chip — selectable filter pill (category filters, venue types). */

import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
}

export function Chip({ label, selected = false, onPress, icon }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ top: 3, bottom: 3 }}
      style={[styles.chip, selected && styles.selected]}
    >
      {icon}
      <Text style={[styles.label, { color: selected ? colors.onPrimary : colors.textMuted }]}>
        {label}
      </Text>
    </Pressable>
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
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm },
});

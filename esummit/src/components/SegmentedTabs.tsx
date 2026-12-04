/**
 * SegmentedTabs — equal-width pill switcher (Day 1 / Day 2 / Day 3, Login / Sign up).
 * Generic over the option value so callers keep their own union types.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../theme';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedTabsProps<T extends string | number> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedTabs<T extends string | number>({
  options,
  value,
  onChange,
  style,
}: SegmentedTabsProps<T>) {
  return (
    <View style={[styles.track, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.pill,
    padding: spacing['1'],
  },
  segment: {
    flex: 1,
    height: minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: colors.primary },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.textMuted },
  labelActive: { color: colors.onPrimary },
});

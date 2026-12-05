/**
 * SegmentedTabs — equal-width pill switcher (Day 1 / Day 2 / Day 3, Login / Sign up).
 * Generic over the option value so callers keep their own union types.
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../theme';
import { PressableScale } from './PressableScale';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  /** Optional second line, e.g. a date under "Day 1". */
  sublabel?: string;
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
          <PressableScale
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.sublabel ? `${o.label}, ${o.sublabel}` : o.label}
            style={[styles.segment, o.sublabel ? styles.segmentTall : null, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {o.label}
            </Text>
            {o.sublabel ? (
              <Text style={[styles.sublabel, active && styles.sublabelActive]} numberOfLines={1}>
                {o.sublabel}
              </Text>
            ) : null}
          </PressableScale>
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
  segmentTall: { height: 52 },
  segmentActive: { backgroundColor: colors.primary },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.textMuted },
  labelActive: { color: colors.onPrimary },
  sublabel: { fontFamily: fontFamily.body, fontSize: fontSize.xxs, color: colors.textMuted, marginTop: 1 },
  sublabelActive: { color: colors.accent },
});

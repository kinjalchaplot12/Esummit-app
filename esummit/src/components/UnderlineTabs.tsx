/**
 * UnderlineTabs — text tabs with a 22×2 lavender underline under the selected
 * one; the underline springs across when the selection moves. No pill backgrounds.
 */

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, fontFamily, minTouchTarget, spacing } from '../theme';

export interface UnderlineTabOption<T> {
  value: T;
  label: string;
}

const LINE = 22;

export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: UnderlineTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const reduceMotion = useReducedMotion();
  /** Centre x of each tab, measured on layout. */
  const [centres, setCentres] = useState<Record<string, number>>({});
  const x = useSharedValue(-100);
  const target = centres[value];

  useEffect(() => {
    if (target === undefined) return;
    const to = target - LINE / 2;
    x.value = reduceMotion || x.value < 0 ? to : withSpring(to, { damping: 18, stiffness: 220 });
  }, [target, reduceMotion, x]);

  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            onLayout={(e: LayoutChangeEvent) => {
              const { x: left, width } = e.nativeEvent.layout;
              const c = left + width / 2;
              setCentres((prev) => (prev[o.value] === c ? prev : { ...prev, [o.value]: c }));
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={styles.tab}
          >
            <Text style={[styles.label, selected && styles.selected]}>{o.label}</Text>
          </Pressable>
        );
      })}
      <Animated.View pointerEvents="none" style={[styles.line, lineStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['4'] },
  tab: { minHeight: minTouchTarget, justifyContent: 'center' },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.textTertiary },
  selected: { color: colors.text },
  line: { position: 'absolute', left: 0, bottom: 6, width: LINE, height: 2, borderRadius: 1, backgroundColor: colors.accent },
});

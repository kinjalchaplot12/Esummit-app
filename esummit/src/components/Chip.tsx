/**
 * Chip — selectable pill (profession choice on the profile form).
 * Radius 10, sentence case: aubergine with textSecondary when off,
 * tactile purple with snow text when selected.
 */

import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, fontFamily, minTouchTarget, radius, spacing, tactile } from '../theme';
import { PressableScale } from './PressableScale';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
}

export function Chip({ label, selected = false, onPress, icon }: ChipProps) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ top: 4, bottom: 4 }}
      style={styles.chip}
    >
      {selected ? (
        <Animated.View entering={FadeIn.duration(180)} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <LinearGradient colors={tactile.gradient} locations={tactile.locations} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      {icon}
      <Text style={[styles.label, { color: selected ? colors.text : colors.textSecondary }]}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['1'],
    height: minTouchTarget - 8, // + 4px hitSlop each side = 44
    paddingHorizontal: 14,
    borderRadius: radius.chip,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 14 },
});

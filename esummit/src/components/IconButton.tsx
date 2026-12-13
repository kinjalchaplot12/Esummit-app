/**
 * IconButton — 44px circular button for back / close / share / utility actions.
 *   variant="raised"  flat surfaceRaised fill (default)
 *   variant="glass"   Glass, for buttons that float over images
 */

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors, iconStroke, minTouchTarget } from '../theme';
import { Glass } from './Glass';
import { PressableScale } from './PressableScale';

interface IconButtonProps {
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'raised' | 'glass';
  /** Icon colour (default snow). */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const SIZE = minTouchTarget;

export function IconButton({ icon: Icon, onPress, accessibilityLabel, variant = 'raised', color, style }: IconButtonProps) {
  const icon = <Icon size={20} color={color ?? colors.text} strokeWidth={iconStroke} />;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, variant === 'raised' && styles.raised, style]}
    >
      {variant === 'glass' ? (
        <Glass radius={SIZE / 2} style={styles.fill}>
          <View style={styles.center}>{icon}</View>
        </Glass>
      ) : (
        icon
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: { backgroundColor: colors.surfaceRaised },
  fill: { width: SIZE, height: SIZE },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

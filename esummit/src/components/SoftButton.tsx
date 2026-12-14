/**
 * SoftButton — the secondary button: flat surfaceRaised pill, 44 tall,
 * lavender icon + snow label, press scale 0.97.
 */

import React from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, iconStroke, minTouchTarget, radius, spacing } from '../theme';
import { PressableScale } from './PressableScale';

interface SoftButtonProps {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  /** Icon after the label. */
  trailingIcon?: LucideIcon;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function SoftButton({ label, onPress, icon: Icon, trailingIcon: Trailing, disabled, fullWidth, accessibilityLabel, style }: SoftButtonProps) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={[styles.button, fullWidth && styles.fullWidth, disabled && styles.disabled, style]}
    >
      {Icon ? <Icon size={18} color={colors.accent} strokeWidth={iconStroke} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.label}>
        {label}
      </Text>
      {Trailing ? <Trailing size={16} color={colors.accent} strokeWidth={iconStroke} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: minTouchTarget,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: spacing['5'],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['2'],
  },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.5 },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
});

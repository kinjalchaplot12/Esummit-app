/**
 * Button — always a pill.
 *   primary  Rebecca Purple fill, white text (main action)
 *   white    white fill, black text (e.g. "Continue with Google", actions on purple cards)
 *   outline  transparent with a border (secondary action)
 *   text     no background (low-emphasis, e.g. "Skip")
 * `loading` swaps the label for a spinner without changing the width.
 */

import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, durations, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../theme';

export type ButtonVariant = 'primary' | 'white' | 'outline' | 'text';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Overrides the variant's label color (e.g. danger "Log out"). */
  labelColor?: string;
  style?: StyleProp<ViewStyle>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const fg: Record<ButtonVariant, string> = {
  primary: colors.onPrimary,
  white: colors.onWhite,
  outline: colors.text,
  text: colors.accent,
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  leftIcon,
  rightIcon,
  labelColor,
  style,
}: ButtonProps): React.JSX.Element {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const isDisabled = disabled || loading;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(0.97, { duration: durations.fast });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: durations.fast });
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        animStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={labelColor ?? fg[variant]} />
      ) : (
        <View style={styles.inner}>
          {leftIcon}
          <Text numberOfLines={1} style={[styles.label, labelSize[size], { color: labelColor ?? fg[variant] }]}>
            {label}
          </Text>
          {rightIcon}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: minTouchTarget,
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.45 },
  label: { fontFamily: fontFamily.bodySemiBold },
});

const variantStyles = StyleSheet.create({
  primary: { backgroundColor: colors.primary },
  white: { backgroundColor: colors.white },
  outline: { backgroundColor: colors.transparent, borderWidth: 1, borderColor: colors.cardBorder },
  text: { backgroundColor: colors.transparent },
});

const sizeStyles = StyleSheet.create({
  sm: { height: minTouchTarget, paddingHorizontal: spacing['4'] },
  md: { height: 50, paddingHorizontal: spacing['6'] },
  lg: { height: 56, paddingHorizontal: spacing['8'] },
});

const labelSize = StyleSheet.create({
  sm: { fontSize: fontSize.sm },
  md: { fontSize: fontSize.base },
  lg: { fontSize: fontSize.md },
});

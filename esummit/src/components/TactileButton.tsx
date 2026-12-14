/**
 * TactileButton — the primary button: ONLY the single main action of a screen.
 *   3-stop gradient (orchid → rebecca → deep), 1px top highlight, 2px inner
 *   bottom shade, coloured drop shadow, pill radius.
 *   Pressed: springs to scale 0.97 + 1px down, shadow tightens, light haptic.
 *   Disabled: flat surfaceRaised, textDisabled label, no shadow.
 * The label never wraps.
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, fontFamily, radius, spacing, tactile } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 18, stiffness: 320 };

interface TactileButtonProps {
  label: string;
  onPress: () => void;
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  /** Icon after the label (e.g. ExternalLink on "Buy on website"). */
  rightIcon?: React.ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function TactileButton({
  label,
  onPress,
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  accessibilityLabel,
  style,
}: TactileButtonProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const isDisabled = disabled || loading;
  const height = size === 'lg' ? 54 : 48;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.03 }, { translateY: pressed.value }],
    shadowRadius: tactile.shadow.shadowRadius - pressed.value * 8,
  }));

  const to = (v: number) => {
    pressed.value = reduceMotion ? v : withSpring(v, SPRING);
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        to(1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      }}
      onPressOut={() => to(0)}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.wrap,
        { height },
        fullWidth && styles.fullWidth,
        !isDisabled && tactile.shadow,
        !isDisabled && animStyle,
        style,
      ]}
    >
      {isDisabled && !loading ? (
        <View style={[StyleSheet.absoluteFill, styles.disabledFill]} />
      ) : (
        <>
          <LinearGradient
            colors={tactile.gradient}
            locations={tactile.locations}
            style={[StyleSheet.absoluteFill, styles.gradient]}
          />
          <View pointerEvents="none" style={styles.shade} />
        </>
      )}
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        <View style={styles.inner}>
          {leftIcon}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[styles.label, isDisabled && styles.labelDisabled]}
          >
            {label}
          </Text>
          {rightIcon}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['6'],
    flexShrink: 0,
  },
  fullWidth: { alignSelf: 'stretch' },
  gradient: {
    borderRadius: radius.pill,
    borderTopWidth: 1,
    borderTopColor: tactile.highlight,
  },
  shade: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: tactile.shade,
  },
  disabledFill: { borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  inner: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  label: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.text },
  labelDisabled: { color: colors.textDisabled },
});

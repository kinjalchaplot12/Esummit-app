/**
 * PressableScale — the app's one pressed state: shrinks to 0.97 while held and
 * springs back on release. Every tappable card and button is built on it so the
 * feel stays consistent. Runs on the UI thread (Reanimated), so it stays smooth
 * even while JS is busy navigating.
 */

import React from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { durations } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const PRESSED_SCALE = 0.97;

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Extra style while held (e.g. a dimmed background). */
  pressedStyle?: StyleProp<ViewStyle>;
}

export function PressableScale({
  style,
  pressedStyle,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...rest
}: PressableScaleProps): React.JSX.Element {
  const scale = useSharedValue(1);
  const [held, setHeld] = React.useState(false);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = (e: GestureResponderEvent) => {
    scale.value = withTiming(PRESSED_SCALE, { duration: durations.fast });
    if (pressedStyle) setHeld(true);
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    scale.value = withTiming(1, { duration: durations.fast });
    if (pressedStyle) setHeld(false);
    onPressOut?.(e);
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, held && pressedStyle, animStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

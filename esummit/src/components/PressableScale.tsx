/**
 * PressableScale — the app's one pressed state: springs to 0.98 while held
 * (`scaleTo` to change it) and springs back on release. With Reduce Motion on,
 * it doesn't scale. Every tappable card and button is built on it so the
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
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const PRESSED_SCALE = 0.98;
const SPRING = { damping: 18, stiffness: 320 };

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Extra style while held (e.g. a dimmed background). */
  pressedStyle?: StyleProp<ViewStyle>;
  /** Scale while held (default 0.98; buttons and tiles use 0.97). */
  scaleTo?: number;
}

export function PressableScale({
  style,
  pressedStyle,
  scaleTo = PRESSED_SCALE,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...rest
}: PressableScaleProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const [held, setHeld] = React.useState(false);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = (e: GestureResponderEvent) => {
    if (!reduceMotion) scale.value = withSpring(scaleTo, SPRING);
    if (pressedStyle) setHeld(true);
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    if (!reduceMotion) scale.value = withSpring(1, SPRING);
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

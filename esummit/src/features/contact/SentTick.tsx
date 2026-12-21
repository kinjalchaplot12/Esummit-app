/**
 * SentTick — the "Message sent" moment on Contact us: a green circle pops in, then a tick
 * draws itself inside it, with a success haptic. With Reduce Motion it just appears.
 */

import React, { useEffect } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TICK_LENGTH = 16; // a little over the tick path's real length (~14.5 in the 24 × 24 box)

export function SentTick({ size = 64 }: { size?: number }): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(reduceMotion ? 1 : 0);
  const draw = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    if (reduceMotion) return;
    pop.value = withSpring(1, { damping: 12, stiffness: 220 });
    draw.value = withDelay(180, withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }));
  }, [draw, pop, reduceMotion]);

  const circleStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 1.5),
    transform: [{ scale: 0.4 + pop.value * 0.6 }],
  }));

  const tickProps = useAnimatedProps(() => ({
    strokeDashoffset: TICK_LENGTH * (1 - draw.value),
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, circleStyle]} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={11} fill={colors.success} />
        <AnimatedPath
          d="M7 12.5 L10.5 16 L17 9"
          fill="none"
          stroke={colors.text}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={TICK_LENGTH}
          animatedProps={tickProps}
        />
      </Svg>
    </Animated.View>
  );
}


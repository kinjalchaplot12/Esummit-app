/**
 * LivePing — a 6px dot with a ring that pings outward (scale 0.6 → 1.6, fading
 * 0.9 → 0, every 1.8s). With Reduce Motion on, just the dot.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme';

const DOT = 6;
const RING = 14;

export function LivePing({ color = colors.success }: { color?: string }) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - t.value),
    transform: [{ scale: 0.6 + t.value }],
  }));

  return (
    <View style={styles.box} accessible={false}>
      {reduceMotion ? null : <Animated.View style={[styles.ring, { borderColor: color }, ringStyle]} />}
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
});

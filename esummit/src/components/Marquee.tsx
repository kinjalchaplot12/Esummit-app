/**
 * Marquee — a row that slides sideways on its own, in a loop, like the
 * website's speaker and sponsor strips.
 *
 * - The children are drawn twice, side by side; the row moves left by exactly
 *   one copy's width and repeats, so the loop has no visible seam.
 * - If the items fit on screen, they're shown still (nothing to scroll).
 * - With "Reduce motion" on, it becomes a normal horizontal scroll row instead.
 * - Items stay tappable while the row moves. The second copy is hidden from
 *   screen readers so each item is announced once.
 */

import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { screenPadding, spacing } from '../theme';

interface MarqueeProps {
  children: React.ReactNode;
  /** Pixels per second. */
  speed?: number;
  /** Space between items (and across the loop seam). */
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

export function Marquee({ children, speed = 32, gap = spacing['3'], style }: MarqueeProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const [copyWidth, setCopyWidth] = useState(0);
  const x = useSharedValue(0);

  const moving = !reduceMotion && copyWidth > 0 && rowWidth > 0 && copyWidth - gap > rowWidth;

  useEffect(() => {
    cancelAnimation(x);
    x.value = 0;
    if (!moving) return;
    x.value = withRepeat(
      withTiming(-copyWidth, { duration: (copyWidth / speed) * 1000, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(x);
  }, [moving, copyWidth, speed, x]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  if (reduceMotion) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { gap }]}
        style={[styles.bleed, style]}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View
      style={[styles.bleed, styles.clip, style]}
      onLayout={(e: LayoutChangeEvent) => setRowWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View style={[styles.track, moving ? null : styles.still, animatedStyle]}>
        <View
          style={[styles.copy, { gap, paddingRight: gap }]}
          onLayout={(e: LayoutChangeEvent) => setCopyWidth(e.nativeEvent.layout.width)}
        >
          {children}
        </View>
        {moving ? (
          <View
            style={[styles.copy, { gap, paddingRight: gap }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {children}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Run edge to edge, past the screen padding, like the website strips. */
  bleed: { marginHorizontal: -screenPadding },
  clip: { overflow: 'hidden' },
  track: { flexDirection: 'row', alignSelf: 'flex-start' },
  still: { paddingLeft: screenPadding },
  copy: { flexDirection: 'row', alignItems: 'flex-start' },
  scrollContent: { paddingHorizontal: screenPadding },
});

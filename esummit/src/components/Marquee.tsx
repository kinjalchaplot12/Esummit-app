/**
 * Marquee — a row that slides sideways on its own, in a loop, like the
 * website's speaker and sponsor strips — and that people can also handle:
 *
 * - Nobody touching it: it drifts left at `speed` px/s, forever.
 * - Finger down (holding): it stops where it is.
 * - Finger dragging: it scrolls sideways like a normal row, either way, with fling.
 * - Finger up: once the fling settles, it starts drifting again from there.
 *
 * How the endless loop works: the children are drawn three times side by side
 * and the row starts on the middle copy. Whenever it drifts out of the middle
 * copy it jumps back by exactly one copy's width; the copies are identical, so
 * the jump can't be seen. A drag can go up to one copy in either direction.
 *
 * - If the items fit on screen, they're shown still (nothing to scroll).
 * - With "Reduce motion" on, it's a normal horizontal scroll row with no drifting.
 * - Items stay tappable. Only the middle copy is read by screen readers.
 */

import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { screenPadding, spacing } from '../theme';

interface MarqueeProps {
  children: React.ReactNode;
  /** Pixels per second while drifting. */
  speed?: number;
  /** Space between items (and across the loop seam). */
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

/** Wait this long after the last touch or fling before drifting again. */
const RESUME_DELAY_MS = 350;

export function Marquee({ children, speed = 32, gap = spacing['3'], style }: MarqueeProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const [copyWidth, setCopyWidth] = useState(0);

  const moving = !reduceMotion && copyWidth > 0 && rowWidth > 0 && copyWidth - gap > rowWidth;

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  /** Current x offset (kept as a float so slow drifting doesn't round to a stop). */
  const pos = useSharedValue(-1);
  const copy = useSharedValue(0);
  const touching = useSharedValue(false);
  const dragging = useSharedValue(false);
  const flinging = useSharedValue(false);
  /** Milliseconds left before drifting resumes. */
  const cooldown = useSharedValue(0);

  useEffect(() => {
    copy.value = copyWidth;
    pos.value = -1; // re-centre on the middle copy when the items change
  }, [copyWidth, copy, pos]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      // While a person is moving it, follow them; while drifting, `pos` leads.
      if (touching.value || dragging.value || flinging.value) pos.value = e.contentOffset.x;
    },
    onBeginDrag: () => {
      dragging.value = true;
    },
    onEndDrag: (e) => {
      dragging.value = false;
      pos.value = e.contentOffset.x;
      cooldown.value = RESUME_DELAY_MS;
    },
    onMomentumBegin: () => {
      flinging.value = true;
    },
    onMomentumEnd: (e) => {
      flinging.value = false;
      pos.value = e.contentOffset.x;
      cooldown.value = RESUME_DELAY_MS;
    },
  });

  const drift = useFrameCallback(({ timeSincePreviousFrame }) => {
    const w = copy.value;
    if (w <= 0) return;
    if (pos.value < 0) {
      // First frame after measuring: start on the middle copy.
      pos.value = w;
      scrollTo(scrollRef, w, 0, false);
      return;
    }
    if (touching.value || dragging.value || flinging.value) return;
    const dt = timeSincePreviousFrame ?? 16;
    if (cooldown.value > 0) {
      cooldown.value -= dt;
      return;
    }
    let x = pos.value + (speed * dt) / 1000;
    // Stay on the middle copy; the jump is invisible because the copies match.
    while (x >= 2 * w) x -= w;
    while (x < w) x += w;
    pos.value = x;
    scrollTo(scrollRef, x, 0, false);
  }, false);

  // `autostart` is only read on mount, before the row is measured, so start and
  // stop the drift here whenever `moving` changes.
  useEffect(() => {
    drift.setActive(moving);
    return () => drift.setActive(false);
  }, [moving, drift]);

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

  const copyStyle = [styles.copy, { gap, paddingRight: gap }];
  const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

  return (
    <View style={[styles.bleed, style]} onLayout={(e: LayoutChangeEvent) => setRowWidth(e.nativeEvent.layout.width)}>
      {moving ? (
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onTouchStart={() => {
            touching.value = true;
          }}
          onTouchEnd={() => {
            touching.value = false;
            cooldown.value = RESUME_DELAY_MS;
          }}
          onTouchCancel={() => {
            touching.value = false;
            cooldown.value = RESUME_DELAY_MS;
          }}
        >
          <View style={copyStyle} {...hidden}>
            {children}
          </View>
          <View style={copyStyle} onLayout={(e: LayoutChangeEvent) => setCopyWidth(e.nativeEvent.layout.width)}>
            {children}
          </View>
          <View style={copyStyle} {...hidden}>
            {children}
          </View>
        </Animated.ScrollView>
      ) : (
        // Measure one copy; if it fits on screen it simply stays still.
        <View style={styles.still}>
          <View style={copyStyle} onLayout={(e: LayoutChangeEvent) => setCopyWidth(e.nativeEvent.layout.width)}>
            {children}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Run edge to edge, past the screen padding, like the website strips. */
  bleed: { marginHorizontal: -screenPadding, overflow: 'hidden' },
  still: { flexDirection: 'row', alignSelf: 'flex-start', paddingLeft: screenPadding },
  copy: { flexDirection: 'row', alignItems: 'flex-start' },
  scrollContent: { paddingHorizontal: screenPadding },
});

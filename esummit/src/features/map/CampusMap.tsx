/**
 * CampusMap — the campus map image, pinch-to-zoom + pan, with venue pins.
 *
 *   - The image "covers" its frame at zoom 1 (no letterboxing), so pan is
 *     clamped to keep the frame filled at every zoom level.
 *   - Pins sit at venue.mapX / mapY (fractions of the image) and are
 *     counter-scaled so they stay the same size while zooming.
 *   - Double-tap zooms in on the tapped point; double-tap again resets.
 *   - `focus` animates the map to centre a venue (used when opened from Event Detail).
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { MapPin } from 'lucide-react-native';
import { PressableScale } from '../../components';
import type { Venue } from '../../data/types';
import { colors, durations, minTouchTarget, radius } from '../../theme';

const MAP_IMAGE = require('../../../assets/images/campus-map.png');
const MAP_SIZE = Image.resolveAssetSource(MAP_IMAGE);

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
/** Zoom used when focusing a venue from outside, if the user is zoomed out further. */
const FOCUS_ZOOM = 1.6;
const ANIM = { duration: durations.normal * 1.4 };

const PIN_SIZE = 34;
const PIN_SIZE_SELECTED = 44;

export interface MapFocus {
  venueId: string;
  /** Changes on every request so focusing the same venue twice still animates. */
  key: number;
}

interface CampusMapProps {
  venues: Venue[];
  selectedId: string | null;
  onSelect: (venueId: string) => void;
  focus?: MapFocus | null;
  /** Accessibility label per pin, e.g. "Venue Name 1, 3 events". */
  pinLabel?: (venue: Venue) => string;
}

export function CampusMap({ venues, selectedId, onSelect, focus, pinLabel }: CampusMapProps) {
  const [frame, setFrame] = useState<{ w: number; h: number } | null>(null);

  // Gesture state (UI thread)
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  // Frame + rendered content size at zoom 1 ("cover" fit), readable from worklets.
  const frameW = useSharedValue(0);
  const frameH = useSharedValue(0);
  const contentW = useSharedValue(0);
  const contentH = useSharedValue(0);

  const content = useMemo(() => {
    if (!frame) return null;
    const fit = Math.max(frame.w / MAP_SIZE.width, frame.h / MAP_SIZE.height);
    return { w: MAP_SIZE.width * fit, h: MAP_SIZE.height * fit };
  }, [frame]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setFrame((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  }, []);

  useEffect(() => {
    if (!frame || !content) return;
    frameW.value = frame.w;
    frameH.value = frame.h;
    contentW.value = content.w;
    contentH.value = content.h;
    // Re-clamp after a resize (e.g. the venue card changed height).
    tx.value = clamp(tx.value, maxOffset(content.w, scale.value, frame.w));
    ty.value = clamp(ty.value, maxOffset(content.h, scale.value, frame.h));
  }, [frame, content, frameW, frameH, contentW, contentH, tx, ty, scale]);

  // Centre a venue when asked to from outside.
  useEffect(() => {
    if (!focus || !frame || !content) return;
    const venue = venues.find((v) => v.id === focus.venueId);
    if (!venue) return;
    const s = Math.max(scale.value, FOCUS_ZOOM);
    const targetX = -(venue.mapX - 0.5) * content.w * s;
    const targetY = -(venue.mapY - 0.5) * content.h * s;
    scale.value = withTiming(s, ANIM);
    tx.value = withTiming(clamp(targetX, maxOffset(content.w, s, frame.w)), ANIM);
    ty.value = withTiming(clamp(targetY, maxOffset(content.h, s, frame.h)), ANIM);
    // Only re-run for a new request (or once layout becomes available).
  }, [focus?.key, frame, content]);

  const gesture = useMemo(() => {
    /** Scale from `prev` to `next` keeping the focal point (frame coords) fixed. */
    function zoomAround(next: number, prev: number, focalX: number, focalY: number) {
      'worklet';
      const px = focalX - frameW.value / 2;
      const py = focalY - frameH.value / 2;
      const k = next / prev;
      scale.value = next;
      tx.value = clamp(px - (px - tx.value) * k, maxOffset(contentW.value, next, frameW.value));
      ty.value = clamp(py - (py - ty.value) * k, maxOffset(contentH.value, next, frameH.value));
    }

    const pan = Gesture.Pan()
      .averageTouches(true)
      .onChange((e) => {
        tx.value = clamp(tx.value + e.changeX, maxOffset(contentW.value, scale.value, frameW.value));
        ty.value = clamp(ty.value + e.changeY, maxOffset(contentH.value, scale.value, frameH.value));
      });

    const pinch = Gesture.Pinch().onChange((e) => {
      const prev = scale.value;
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev * e.scaleChange));
      zoomAround(next, prev, e.focalX, e.focalY);
    });

    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .onEnd((e, success) => {
        if (!success) return;
        if (scale.value > MIN_ZOOM + 0.01) {
          scale.value = withTiming(MIN_ZOOM, ANIM);
          tx.value = withTiming(0, ANIM);
          ty.value = withTiming(0, ANIM);
          return;
        }
        // Same maths as pinch, applied once and animated.
        const px = e.x - frameW.value / 2;
        const py = e.y - frameH.value / 2;
        const k = DOUBLE_TAP_ZOOM / scale.value;
        const nx = clamp(px - (px - tx.value) * k, maxOffset(contentW.value, DOUBLE_TAP_ZOOM, frameW.value));
        const ny = clamp(py - (py - ty.value) * k, maxOffset(contentH.value, DOUBLE_TAP_ZOOM, frameH.value));
        scale.value = withTiming(DOUBLE_TAP_ZOOM, ANIM);
        tx.value = withTiming(nx, ANIM);
        ty.value = withTiming(ny, ANIM);
      });

    return Gesture.Race(doubleTap, Gesture.Simultaneous(pan, pinch));
  }, [scale, tx, ty, frameW, frameH, contentW, contentH]);

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  // Draw the selected pin last so it sits above its neighbours.
  const orderedVenues = useMemo(
    () => [...venues].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId)),
    [venues, selectedId],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.frame} onLayout={onLayout}>
        {frame && content ? (
          <Animated.View
            style={[
              styles.content,
              {
                width: content.w,
                height: content.h,
                left: (frame.w - content.w) / 2,
                top: (frame.h - content.h) / 2,
              },
              contentStyle,
            ]}
          >
            <Image source={MAP_IMAGE} style={styles.image} resizeMode="stretch" accessible={false} />
            {orderedVenues.map((v) => (
              <VenuePin
                key={v.id}
                venue={v}
                x={v.mapX * content.w}
                y={v.mapY * content.h}
                selected={v.id === selectedId}
                zoom={scale}
                onPress={() => onSelect(v.id)}
                label={pinLabel ? pinLabel(v) : v.name}
              />
            ))}
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

// ─── Pin ──────────────────────────────────────────────────────────────────────

interface VenuePinProps {
  venue: Venue;
  x: number;
  y: number;
  selected: boolean;
  zoom: SharedValue<number>;
  onPress: () => void;
  label: string;
}

function VenuePin({ x, y, selected, zoom, onPress, label }: VenuePinProps) {
  // Undo the map's zoom so pins keep a constant on-screen size.
  const counterScale = useAnimatedStyle(() => ({ transform: [{ scale: 1 / zoom.value }] }));
  const size = selected ? PIN_SIZE_SELECTED : PIN_SIZE;

  return (
    <Animated.View
      style={[styles.pinBox, { left: x - minTouchTarget / 2, top: y - minTouchTarget / 2 }, counterScale]}
    >
      <PressableScale
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        style={styles.pinTouch}
      >
        <View
          style={[
            styles.pin,
            { width: size, height: size, borderRadius: size / 2 },
            selected && styles.pinSelected,
          ]}
        >
          <MapPin
            size={selected ? 22 : 18}
            color={selected ? colors.onAccent : colors.onPrimary}
            strokeWidth={2.25}
          />
        </View>
      </PressableScale>
    </Animated.View>
  );
}

// ─── Maths (worklet-safe) ─────────────────────────────────────────────────────

/** How far the content may move from centre on one axis before showing a gap. */
function maxOffset(contentSize: number, scale: number, frameSize: number) {
  'worklet';
  return Math.max(0, (contentSize * scale - frameSize) / 2);
}

function clamp(value: number, limit: number) {
  'worklet';
  return Math.min(limit, Math.max(-limit, value));
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  content: { position: 'absolute' },
  image: { width: '100%', height: '100%' },
  pinBox: { position: 'absolute', width: minTouchTarget, height: minTouchTarget },
  pinTouch: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pin: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.transparent,
  },
  pinSelected: { backgroundColor: colors.accent, borderColor: colors.white },
});

/**
 * Glass — liquid-glass wrapper for layers that float over content (tab bar,
 * bottom sheets, name plates over photos, buttons over images). Never for cards
 * or lists (ui-redesign-v2-spec.md §1, §3).
 *
 *   iOS:     expo-blur BlurView (tint "dark", glass.blurIntensity), then a tint
 *            layer, a 1px glass.border and a 1px top highlight on top.
 *   Android: solid glass.fallback. expo-blur's Android blur (blurMethod
 *            "dimezisBlurView") only works with a BlurTargetView wrapped around
 *            the exact content being blurred; floating layers here (tab bar,
 *            plates) don't own that content, so we use the solid fallback.
 *   Reduce Transparency on: solid glass.fallback everywhere.
 * Keep it to at most 3 glass layers on screen (performance).
 */

import React, { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { glass } from '../theme';

export type GlassTint = 'tint' | 'tintBar' | 'tintSheet';

interface GlassProps {
  /** Corner radius (number), or per-corner radii via `style`. */
  radius?: number;
  tint?: GlassTint;
  /** Draw the hairline border (default true). */
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

// One shared "Reduce transparency" listener for every Glass on screen (a speaker grid
// can show 20 plates; they shouldn't each subscribe).
let reduceTransparency = false;
const listeners = new Set<() => void>();
let subscription: { remove: () => void } | null = null;

function setReduceTransparency(v: boolean) {
  if (v === reduceTransparency) return;
  reduceTransparency = v;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!subscription) {
    subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(setReduceTransparency)
      .catch(() => undefined);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && subscription) {
      subscription.remove();
      subscription = null;
    }
  };
}

/** True while the system "Reduce transparency" setting is on (iOS; always false on Android). */
export function useReduceTransparency(): boolean {
  return useSyncExternalStore(subscribe, () => reduceTransparency);
}

export function Glass({ radius = 0, tint = 'tint', bordered = true, style, children }: GlassProps) {
  const reduceTransparency = useReduceTransparency();
  const blur = Platform.OS === 'ios' && !reduceTransparency;

  return (
    <View style={[styles.wrap, { borderRadius: radius }, style]}>
      {blur ? (
        <>
          <BlurView intensity={glass.blurIntensity} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: glass[tint] }]} />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.fallback }]} />
      )}
      {bordered ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.border, { borderRadius: radius }]} />
      ) : null}
      <View pointerEvents="none" style={styles.highlight} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  border: { borderWidth: 1, borderColor: glass.border },
  highlight: {
    position: 'absolute',
    top: 1,
    left: 12,
    right: 12,
    height: 1,
    backgroundColor: glass.highlight,
  },
});

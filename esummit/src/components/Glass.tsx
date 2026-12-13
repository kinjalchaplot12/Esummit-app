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

import React, { useEffect, useState } from 'react';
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

/** True while the system "Reduce transparency" setting is on (iOS; always false on Android). */
export function useReduceTransparency(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((v) => alive && setOn(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return on;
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

/**
 * DateTiles — a horizontal row of 64×64 filter tiles (Events "When", Campus filters).
 * Each tile: a big line (Big Shoulders 800, 24) over a small label (Hanken 600, 11),
 * or a lavender icon over a label. `stretch` makes equal-width tiles in one row. The selected tile is tactile (gradient, top highlight,
 * coloured shadow, snow text); the rest are flat surface tiles.
 * Press scale 0.97 and a selection haptic.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing, tactile } from '../theme';
import { PressableScale } from './PressableScale';

export interface DateTileOption<T> {
  value: T;
  /** Big line ("All", "16", "Other"). Leave out when there's an icon. */
  big?: string;
  icon?: LucideIcon;
  /** Small line under it ("Day 1"). */
  small?: string;
  accessibilityLabel?: string;
}

interface DateTilesProps<T> {
  options: DateTileOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Tile width (64 by default; 72-tall tiles for icons pass height). */
  size?: number;
  height?: number;
  /** Fill the row with equal-width tiles instead of a horizontal scroll (Campus filters). */
  stretch?: boolean;
}

export function DateTiles<T extends string | number>({
  options,
  value,
  onChange,
  size = 64,
  height = 64,
  stretch = false,
}: DateTilesProps<T>) {
  const tiles = options.map((o) => {
    const selected = o.value === value;
    const fg = selected ? colors.text : colors.textSecondary;
    return (
      <PressableScale
        key={String(o.value)}
        scaleTo={0.97}
        onPress={() => {
          if (selected) return;
          Haptics.selectionAsync().catch(() => undefined);
          onChange(o.value);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={o.accessibilityLabel ?? [o.big, o.small].filter(Boolean).join(', ')}
        style={[
          styles.tile,
          stretch ? styles.stretch : { width: size },
          { height },
          selected ? tactile.shadow : styles.flat,
        ]}
      >
        {selected ? (
          // The tactile fill fades in on the newly selected tile.
          <Animated.View entering={FadeIn.duration(180)} pointerEvents="none" style={StyleSheet.absoluteFill}>
            <LinearGradient
              colors={tactile.gradient}
              locations={tactile.locations}
              style={[StyleSheet.absoluteFill, styles.gradient]}
            />
            <View pointerEvents="none" style={styles.shade} />
          </Animated.View>
        ) : null}
        {o.icon ? (
          <o.icon
            size={22}
            color={selected ? colors.text : colors.accent}
            strokeWidth={iconStroke}
          />
        ) : null}
        {o.big ? (
          <Text
            style={[styles.big, { color: fg }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            maxFontSizeMultiplier={1.3}
          >
            {o.big}
          </Text>
        ) : null}
        {o.small ? (
          <Text
            style={[styles.small, o.icon && styles.iconLabel, { color: fg }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.3}
          >
            {o.small}
          </Text>
        ) : null}
      </PressableScale>
    );
  });

  if (stretch) {
    return (
      <View style={[styles.row, styles.stretchRow]} accessibilityRole="tablist">
        {tiles}
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.bleed}
      accessibilityRole="tablist"
    >
      {tiles}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -screenPadding, flexGrow: 0 },
  row: { paddingHorizontal: screenPadding, paddingVertical: spacing['3'], gap: spacing['2'] },
  stretchRow: { flexDirection: 'row', paddingHorizontal: 0 },
  stretch: { flex: 1 },
  iconLabel: { fontSize: 12, lineHeight: 15, marginTop: 4 },
  tile: { borderRadius: radius.tile, alignItems: 'center', justifyContent: 'center', gap: 2 },
  flat: { backgroundColor: colors.surface },
  gradient: { borderRadius: radius.tile, borderTopWidth: 1, borderTopColor: tactile.highlight },
  shade: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: tactile.shade,
  },
  big: { fontFamily: fontFamily.display, fontSize: 24, lineHeight: 26 },
  small: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 13 },
});

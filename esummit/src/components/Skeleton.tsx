/**
 * Skeleton — pulsing placeholder blocks shown while a list loads.
 *   <Skeleton />            one block (pass width / height / radius)
 *   <EventGridSkeleton />   2-column grid of square card shapes (Events, My events)
 *   <EventRowSkeleton />    two side-by-side squares (Home → Happening now)
 *   <SpeakerGridSkeleton /> keynote bar + 2-column speaker cards
 * All share one pulse so blocks on a screen stay in step.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius, spacing } from '../theme';

const GUTTER = spacing['3'];

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shimmers surface → surfaceRaised → surface over 1.2s, forever (static with
 * Reduce Motion). Hidden from screen readers; the parent announces "Loading".
 */
export function Skeleton({ width = '100%', height = 16, borderRadius = radius.sm, style }: SkeletonProps) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [reduceMotion, t]);

  const animStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(t.value, [0, 1], [colors.surface, colors.surfaceRaised]),
  }));

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.block, { width, height, borderRadius }, animStyle, style]}
    />
  );
}

/** A square card shape with two text bars near the bottom, matching EventCard. */
/** Same shape as EventCard: a 4:5 poster with the details below. */
function CardShape() {
  return (
    <View style={styles.cardShape}>
      <View style={styles.posterShape} />
      <View style={styles.cardLines}>
        <Skeleton width="80%" height={14} />
        <Skeleton width="45%" height={18} borderRadius={radius.pill} />
        <Skeleton width="55%" height={10} />
        <Skeleton width="45%" height={10} />
      </View>
    </View>
  );
}

function LoadingRegion({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={style}
      accessible
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
    >
      {children}
    </View>
  );
}

export function EventGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <LoadingRegion style={styles.grid}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.cell}>
          <CardShape />
        </View>
      ))}
    </LoadingRegion>
  );
}

export function EventRowSkeleton() {
  return (
    <LoadingRegion style={styles.row}>
      <View style={styles.rowCell}>
        <CardShape />
      </View>
      <View style={styles.rowCell}>
        <CardShape />
      </View>
    </LoadingRegion>
  );
}

export function SpeakerGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <LoadingRegion style={styles.speakers}>
      <Skeleton height={112} borderRadius={radius.cardLg} />
      <View style={styles.grid}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={styles.cell}>
            <View style={styles.speakerShape}>
              <Skeleton width={72} height={72} borderRadius={36} />
              <Skeleton width="70%" height={14} />
              <Skeleton width="50%" height={10} />
            </View>
          </View>
        ))}
      </View>
    </LoadingRegion>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
  row: { flexDirection: 'row', gap: GUTTER },
  rowCell: { flex: 1 },
  cardShape: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  posterShape: { width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.surfaceAlt },
  cardLines: { gap: spacing['2'], padding: spacing['3'] },
  speakers: { gap: spacing['4'] },
  speakerShape: {
    alignItems: 'center',
    gap: spacing['2'],
    padding: spacing['4'],
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
});

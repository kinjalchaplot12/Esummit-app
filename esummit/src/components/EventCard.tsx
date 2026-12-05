/**
 * EventCard — square (1:1, radius 22) image card.
 *   background   event image, or ImagePlaceholder (Indigo Ink + faint circles + image icon)
 *   top-left     category pill (dark translucent, uppercase) — or a status badge when `status` is set
 *   top-right    white prize-pool pill with trophy (only when the event has a prize)
 *   bottom       name, clock + time, pin + venue over a dark gradient
 * Pass `size` for a fixed square (horizontal rails), or omit it to fill the parent's width (grids).
 */

import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Award,
  Clock,
  Lightbulb,
  MapPin,
  Mic,
  Store,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import type { EventCategory, SummitEvent } from '../data/types';
import { cardScrim, colors, fontFamily, fontSize, radius, spacing } from '../theme';
import { Badge } from './Badge';
import { ImagePlaceholder } from './ImagePlaceholder';
import { PressableScale } from './PressableScale';

export const categoryIcons: Record<EventCategory, LucideIcon> = {
  Competition: Trophy,
  Talk: Mic,
  Workshop: Lightbulb,
  Expo: Store,
  Networking: Users,
  Ceremony: Award,
};

const CARD_RADIUS = 22;

interface EventCardProps {
  event: SummitEvent;
  /** Fixed width = height. Omit to fill the parent's width. */
  size?: number;
  status?: 'live' | 'next';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const statusLabel = { live: '● LIVE', next: 'Up next' } as const;

export function EventCard({ event, size, status, onPress, style }: EventCardProps) {
  const handlePress = onPress ?? (() => router.push(`/event/${event.id}`));
  const statusPrefix = status === 'live' ? 'Live now: ' : status === 'next' ? 'Up next: ' : '';
  const prize = event.prizePool ? ` Prize pool ${event.prizePool}.` : '';

  return (
    <PressableScale
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${statusPrefix}${event.name}. ${event.category}. ${event.startTime} at ${event.venue}.${prize}`}
      style={[styles.card, size ? { width: size, height: size } : styles.fill, style]}
    >
      {event.image ? (
        <Image source={{ uri: event.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <ImagePlaceholder />
      )}

      <LinearGradient
        colors={cardScrim.colors}
        locations={cardScrim.locations}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.topRow}>
        {status ? (
          <Badge label={statusLabel[status]} tone={status === 'live' ? 'success' : 'accent'} />
        ) : (
          <View style={styles.category}>
            <Text style={styles.categoryText} numberOfLines={1}>
              {event.category.toUpperCase()}
            </Text>
          </View>
        )}
        {event.prizePool ? (
          <View style={styles.prize}>
            <Trophy size={11} color={colors.onWhite} strokeWidth={2.25} />
            <Text style={styles.prizeText} numberOfLines={1}>
              {event.prizePool}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {event.name}
        </Text>
        <View style={styles.meta}>
          <Clock size={12} color={colors.accent} strokeWidth={2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {event.startTime}
          </Text>
        </View>
        <View style={styles.meta}>
          <MapPin size={12} color={colors.accent} strokeWidth={2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {event.venue}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.secondary,
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  fill: { width: '100%', aspectRatio: 1 },
  // Wraps on narrow cards (small phones): the prize pill drops to its own line,
  // still right-aligned, instead of truncating the category.
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: spacing['1'],
    padding: 10,
  },
  category: {
    flexShrink: 1,
    backgroundColor: colors.glassDark,
    borderRadius: radius.pill,
    paddingHorizontal: spacing['2'],
    paddingVertical: 3,
  },
  categoryText: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.text,
  },
  prize: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
    marginLeft: 'auto',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  prizeText: { fontFamily: fontFamily.bodyBold, fontSize: 10, color: colors.onWhite },
  body: { paddingHorizontal: spacing['3'], paddingBottom: spacing['3'], gap: 3 },
  name: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * 1.2,
    color: colors.text,
    marginBottom: 2,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing['1'] },
  metaText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.xxs, color: colors.text, opacity: 0.85 },
});

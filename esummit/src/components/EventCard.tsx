/**
 * EventCard — square (1:1, radius 22) image card for an API event.
 *   background   card image, or ImagePlaceholder (Indigo Ink + faint circles + image icon)
 *   top-left     status: LIVE / Up next (Happening now), else Registered / Registration open /
 *                Coming soon (date TBA) / Closed — all from server flags
 *   bottom       name, clock + India time (or "Date to be announced"), pin + venue
 * Pass `size` for a fixed square (horizontal rails), or omit it to fill the parent's width (grids).
 */

import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock, MapPin } from 'lucide-react-native';
import type { AppEvent } from '../features/events/model';
import { formatShortDate } from '../lib/format';
import { cardScrim, colors, fontFamily, fontSize, spacing } from '../theme';
import { Badge, type BadgeTone } from './Badge';
import { ImagePlaceholder } from './ImagePlaceholder';
import { PressableScale } from './PressableScale';

const CARD_RADIUS = 22;

interface EventCardProps {
  event: AppEvent;
  /** Fixed width = height. Omit to fill the parent's width. */
  size?: number;
  status?: 'live' | 'next';
  /** Show the date before the time (lists that mix days). */
  showDate?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const statusBadge = { live: { label: '● LIVE', tone: 'success' }, next: { label: 'Up next', tone: 'accent' } } as const;

/** What the top-left tag says when no live/next status is given. */
export function registrationTag(e: AppEvent): { label: string; tone: BadgeTone } {
  if (e.isRegistered) return { label: 'Registered ✓', tone: 'success' };
  if (e.dateTba) return { label: 'Coming soon', tone: 'neutral' };
  if (e.registrationOpen) return { label: 'Registration open', tone: 'accent' };
  return { label: 'Registration closed', tone: 'neutral' };
}

export function EventCard({ event, size, status, showDate = false, onPress, style }: EventCardProps) {
  const handlePress = onPress ?? (() => router.push(`/event/${encodeURIComponent(event.slug)}`));
  const statusPrefix = status === 'live' ? 'Live now: ' : status === 'next' ? 'Up next: ' : '';
  const tag = status ? statusBadge[status] : registrationTag(event);
  const when = event.dateTba || !event.startTime
    ? 'Date to be announced'
    : showDate && event.istDate
      ? `${formatShortDate(event.istDate)} · ${event.startTime}`
      : event.startTime;

  return (
    <PressableScale
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${statusPrefix}${event.name}. ${tag.label}. ${when} at ${event.venue}.`}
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
        <Badge label={tag.label} tone={tag.tone} />
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {event.name}
        </Text>
        <View style={styles.meta}>
          <Clock size={12} color={colors.accent} strokeWidth={2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {when}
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
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: spacing['1'],
    padding: 10,
  },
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

/**
 * EventCard — event poster card for an API event.
 *   poster       the card image at 4:5 (the website's 1080 × 1350 posters), shown whole,
 *                or ImagePlaceholder (Indigo Ink + faint circles + image icon)
 *   below        name; status tag (● LIVE while live, else Registered / Registration open /
 *                Coming soon / Registration closed, from server flags); clock + India time
 *                (or "Date to be announced"); pin + venue
 * Pass `size` for a fixed width (horizontal rails), or omit it to fill the parent's width (grids).
 */

import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Clock, MapPin } from 'lucide-react-native';
import type { AppEvent } from '../features/events/model';
import { formatShortDate } from '../lib/format';
import { colors, fontFamily, fontSize, spacing } from '../theme';
import { Badge, type BadgeTone } from './Badge';
import { ImagePlaceholder } from './ImagePlaceholder';
import { PressableScale } from './PressableScale';

const CARD_RADIUS = 22;
/** Width ÷ height of event posters (1080 × 1350). */
export const POSTER_ASPECT = 4 / 5;

interface EventCardProps {
  event: AppEvent;
  /** Fixed card width. Omit to fill the parent's width. */
  size?: number;
  status?: 'live' | 'next';
  /** Show the date before the time (lists that mix days). */
  showDate?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const LIVE_TAG = { label: '● LIVE', tone: 'success' } as const;

/** The status tag under the event name (registration state, from server flags). */
export function registrationTag(e: AppEvent): { label: string; tone: BadgeTone } {
  if (e.isRegistered) return { label: 'Registered ✓', tone: 'success' };
  if (e.dateTba) return { label: 'Coming soon', tone: 'neutral' };
  if (e.registrationOpen) return { label: 'Registration open', tone: 'accent' };
  return { label: 'Registration closed', tone: 'neutral' };
}

export function EventCard({ event, size, status, showDate = false, onPress, style }: EventCardProps) {
  const handlePress = onPress ?? (() => router.push(`/event/${encodeURIComponent(event.slug)}`));
  const statusPrefix = status === 'live' ? 'Live now: ' : status === 'next' ? 'Up next: ' : '';
  // "Up next" isn't shown on the card; live events say LIVE, the rest their registration state.
  const tag = status === 'live' ? LIVE_TAG : registrationTag(event);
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
      style={[styles.card, size ? { width: size } : styles.fill, style]}
    >
      <View style={styles.poster}>
        {event.image ? (
          <Image source={{ uri: event.image }} style={StyleSheet.absoluteFill} resizeMode="contain" />
        ) : (
          <ImagePlaceholder />
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2} ellipsizeMode="tail">
          {event.name}
        </Text>
        <View style={styles.tagRow}>
          <Badge label={tag.label} tone={tag.tone} />
        </View>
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

const NAME_LINE = fontSize.base * 1.2;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
  },
  fill: { width: '100%' },
  /** The whole poster: same shape as the image, so nothing is cropped. */
  poster: { width: '100%', aspectRatio: POSTER_ASPECT, backgroundColor: colors.secondary },
  body: { paddingHorizontal: spacing['3'], paddingTop: spacing['2'], paddingBottom: spacing['3'], gap: 3 },
  name: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: fontSize.base,
    lineHeight: NAME_LINE,
    color: colors.text,
  },
  tagRow: { flexDirection: 'row', marginTop: 2, marginBottom: spacing['1'] },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing['1'] },
  metaText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.xxs, color: colors.textMuted },
});

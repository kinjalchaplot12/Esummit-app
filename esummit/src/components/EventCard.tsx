/**
 * EventCard — one style everywhere (Events grid, My events, Home).
 * No card background or border: the poster and text sit straight on the page.
 *   poster   4:5 (the website's 1080 × 1350 posters), radius 18, shown whole,
 *            nothing drawn on top. No image: a placeholder tone + faint calendar icon.
 *   name     Hanken 600 15/20, 2 lines max
 *   status   6px dot (a live ping when live) + text; logic in eventStatusKind (model.ts)
 *   time     start time in Big Shoulders lilac ("10:00 AM", "Time TBA"), venue beside it
 *   date     with `showDate`: "Saturday 16 Jan" under the time (lists that mix days)
 * Pass `size` for a fixed width (horizontal rails), or omit it to fill the parent's width (grids).
 */

import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import { clock12, eventStatusKind, weekdayShortDate, type AppEvent, type EventStatusKind } from '../features/events/model';
import { useNow } from '../lib/useNow';
import { colors, fontFamily, iconStroke, placeholderTone, radius, typography } from '../theme';
import { LivePing } from './LivePing';
import { PressableScale } from './PressableScale';

/** Width ÷ height of event posters (1080 × 1350). */
export const POSTER_ASPECT = 4 / 5;

interface EventCardProps {
  event: AppEvent;
  /** Fixed card width. Omit to fill the parent's width. */
  size?: number;
  /** Show the date under the time (My events, the Events "All" view). */
  showDate?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Label and colours for each status (the dot and the text). */
export const EVENT_STATUS: Record<EventStatusKind, { label: string; dot: string; text: string }> = {
  live: { label: 'Live now', dot: colors.success, text: colors.success },
  registered: { label: 'Registered', dot: colors.accent, text: colors.accent },
  open: { label: 'Registration open', dot: colors.success, text: colors.success },
  soon: { label: 'Coming soon', dot: colors.textTertiary, text: colors.textSecondary },
  closed: { label: 'Registration closed', dot: colors.textTertiary, text: colors.textSecondary },
};

/** Memoised: grids re-render on every search keystroke, and the cards' props rarely change. */
export const EventCard = React.memo(function EventCard({ event, size, showDate = false, onPress, style }: EventCardProps) {
  const now = useNow(60_000);
  const kind = eventStatusKind(event, now);
  const status = EVENT_STATUS[kind];
  const handlePress = onPress ?? (() => router.push(`/event/${encodeURIComponent(event.slug)}`));
  const time = event.startTime ? clock12(event.startTime) : 'Time TBA';
  const date = event.istDate && !event.dateTba ? weekdayShortDate(event.istDate) : 'Date to be announced';

  return (
    <PressableScale
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${event.name}. ${status.label}. ${showDate ? `${date}, ` : ''}${time}, ${event.venue}.`}
      style={[size ? { width: size } : styles.fill, style]}
    >
      <View style={[styles.poster, !event.image && { backgroundColor: placeholderTone(event.slug) }]}>
        {event.image ? (
          <Image source={{ uri: event.image }} style={StyleSheet.absoluteFill} resizeMode="contain" />
        ) : (
          <CalendarDays size={28} color={colors.accent} strokeWidth={iconStroke} style={styles.placeholderIcon} />
        )}
      </View>

      <Text style={styles.name} numberOfLines={2}>
        {event.name}
      </Text>

      {event.category === 'SPEAKER_SESSION' && (event.speakerSessionType === 'PANELISTS' || event.speakerSessionType === 'SPEAKER') ? (
        <Text style={styles.sessionTag}>{event.speakerSessionType === 'PANELISTS' ? 'Panelists' : 'Speaker'}</Text>
      ) : null}

      <View style={styles.status}>
        {kind === 'live' ? <LivePing /> : <View style={[styles.dot, { backgroundColor: status.dot }]} />}
        <Text style={[styles.statusText, { color: status.text }]} numberOfLines={1}>
          {status.label}
        </Text>
      </View>

      <View style={styles.when}>
        <Text style={styles.time} numberOfLines={1}>
          {time}
        </Text>
        <Text style={styles.venue} numberOfLines={1}>
          {event.venue}
        </Text>
      </View>
      {showDate ? (
        <Text style={styles.date} numberOfLines={1}>
          {date}
        </Text>
      ) : null}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  fill: { width: '100%' },
  poster: {
    width: '100%',
    aspectRatio: POSTER_ASPECT,
    borderRadius: radius.list,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: { opacity: 0.35 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text, marginTop: 10 },
  sessionTag: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.accentText, marginTop: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 4 },
  statusText: { flexShrink: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 12.5 },
  when: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  time: { ...typography.cardTime, color: colors.accentText },
  venue: { flex: 1, fontFamily: fontFamily.body, fontSize: 12.5, color: colors.textTertiary },
  date: { fontFamily: fontFamily.bodyMedium, fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
});

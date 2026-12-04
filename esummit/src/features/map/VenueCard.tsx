/**
 * VenueCard — bottom card on the Map tab for the selected venue:
 *   name, "X events here", Directions (Google Maps), and the venue's events
 *   with day / time (tap → Event Detail). Without a selection it shows a hint.
 */

import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, MapPin, Navigation } from 'lucide-react-native';
import { Button } from '../../components';
import type { SummitEvent, Venue } from '../../data/types';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../../theme';

/** Roughly 2.5 rows, so a longer list visibly continues. */
const LIST_MAX_HEIGHT = 150;

interface VenueCardProps {
  venue: Venue | null;
  events: SummitEvent[];
}

/** Universal directions URL: no API key, works on Android and iOS (app spec §7.4). */
export function directionsUrl(venue: Venue): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${venue.lat},${venue.lng}`;
}

export function eventsHereLabel(count: number): string {
  return `${count} ${count === 1 ? 'event' : 'events'} here`;
}

export function VenueCard({ venue, events }: VenueCardProps) {
  if (!venue) {
    return (
      <View style={[styles.card, styles.hint]}>
        <View style={styles.hintIcon}>
          <MapPin size={18} color={colors.onPrimary} strokeWidth={2} />
        </View>
        <Text style={styles.hintText}>Tap a pin to see what's happening at that venue.</Text>
      </View>
    );
  }

  const openDirections = () => {
    Linking.openURL(directionsUrl(venue)).catch(() => undefined);
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
            {venue.name}
          </Text>
          <Text style={styles.count}>{eventsHereLabel(events.length)}</Text>
        </View>
        <Button
          label="Directions"
          size="sm"
          onPress={openDirections}
          accessibilityLabel={`Directions to ${venue.name} in Google Maps`}
          leftIcon={<Navigation size={16} color={colors.onPrimary} strokeWidth={2} />}
        />
      </View>

      {events.length > 0 ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {events.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => router.push(`/event/${e.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${e.name}, Day ${e.day}, ${e.startTime} to ${e.endTime}`}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.dayBox}>
                <Text style={styles.dayLabel}>DAY</Text>
                <Text style={styles.dayNumber}>{e.day}</Text>
              </View>
              <View style={styles.rowText}>
                <Text style={styles.eventName} numberOfLines={1}>
                  {e.name}
                </Text>
                <Text style={styles.time}>
                  {e.startTime} – {e.endTime}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} strokeWidth={2} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>No events scheduled here.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.cardLg,
    padding: spacing['4'],
    gap: spacing['3'],
  },
  hint: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  hintIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  headText: { flex: 1 },
  name: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  count: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted, marginTop: 2 },
  list: { maxHeight: LIST_MAX_HEIGHT },
  listContent: { gap: spacing['2'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    minHeight: minTouchTarget,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingVertical: spacing['2'],
    paddingHorizontal: spacing['3'],
  },
  rowPressed: { opacity: 0.7 },
  dayBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 9, color: colors.onAccent, letterSpacing: 0.5 },
  dayNumber: { fontFamily: fontFamily.heading, fontSize: fontSize.md, color: colors.onAccent, lineHeight: 18 },
  rowText: { flex: 1 },
  eventName: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text },
  time: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  empty: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});

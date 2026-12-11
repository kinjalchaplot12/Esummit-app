/**
 * VenueCard — one venue on the Map tab: name, type and "X events here".
 *
 * Tapping it opens the phone's Google Maps on the venue's coordinates, like a
 * shared location in WhatsApp. No map SDK or API key is needed. "Directions"
 * opens Google Maps with a route to the venue.
 */

import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { MapPin, Navigation } from 'lucide-react-native';
import { Button, PressableScale } from '../../components';
import type { Venue, VenueCategory } from '../../data/types';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../../theme';

/** Shows a pin at the venue. Opens the Google Maps app if installed, otherwise the browser. */
export function locationUrl(venue: Venue): string {
  return `https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}`;
}

/** Route from the person's location to the venue. */
export function directionsUrl(venue: Venue): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${venue.lat},${venue.lng}`;
}

export function eventsHereLabel(count: number): string {
  return `${count} ${count === 1 ? 'event' : 'events'} here`;
}

const CATEGORY_LABEL: Record<VenueCategory, string> = {
  HOSTEL: 'Hostel',
  VENUE: 'Venue',
  FOOD: 'Food',
  PARKING: 'Parking',
  HELP_DESK: 'Help desk',
  MEDICAL: 'Medical',
  WASHROOM: 'Washroom',
  ATM: 'ATM',
  GATE: 'Gate',
  OTHER: 'Place',
};

const open = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

interface VenueCardProps {
  venue: Venue;
  eventCount: number;
}

export function VenueCard({ venue, eventCount }: VenueCardProps) {
  const subtitle =
    eventCount > 0
      ? `${CATEGORY_LABEL[venue.category]} · ${eventsHereLabel(eventCount)}`
      : CATEGORY_LABEL[venue.category];

  return (
    <PressableScale
      onPress={() => open(locationUrl(venue))}
      accessibilityRole="button"
      accessibilityLabel={`${venue.name}, ${subtitle}. Open in Google Maps`}
      style={styles.card}
    >
      <View style={styles.icon}>
        <MapPin size={20} color={colors.onPrimary} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2}>
          {venue.name}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Text style={styles.hint}>Tap to open in Maps</Text>
      </View>
      <Button
        label="Directions"
        size="sm"
        onPress={() => open(directionsUrl(venue))}
        accessibilityLabel={`Directions to ${venue.name} in Google Maps`}
        leftIcon={<Navigation size={16} color={colors.onPrimary} strokeWidth={2} />}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    minHeight: minTouchTarget,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.cardLg,
    padding: spacing['4'],
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  name: { fontFamily: fontFamily.heading, fontSize: fontSize.lg, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted, marginTop: 2 },
  hint: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.accent, marginTop: 4 },
});

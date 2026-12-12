/**
 * VenueCard — one campus place on the Map tab: name, category, optional description.
 *
 * Tapping it opens the phone's Google Maps on the place's coordinates, like a
 * shared location in WhatsApp. No map SDK or API key is needed. "Directions"
 * opens Google Maps with a route to the place (app-data-guide.md §6).
 */

import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { MapPin, Navigation } from 'lucide-react-native';
import { Button, PressableScale } from '../../components';
import type { CampusLocation, LocationCategory } from '../../lib/schemas';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../../theme';

/** Shows a pin at the place. Opens the Google Maps app if installed, otherwise the browser. */
export function locationUrl(place: CampusLocation): string {
  return `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
}

/** Route from the person's location to the place. */
export function directionsUrl(place: CampusLocation): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
}

export const CATEGORY_LABEL: Record<LocationCategory, string> = {
  HOSTEL: 'Hostel',
  VENUE: 'Venue',
  FOOD: 'Food',
  PARKING: 'Parking',
  HELP_DESK: 'Help desk',
  MEDICAL: 'Medical',
  WASHROOM: 'Washroom',
  ATM: 'ATM',
  GATE: 'Gate',
  OTHER: 'Other',
};

const open = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

export function VenueCard({ place }: { place: CampusLocation }) {
  const category = CATEGORY_LABEL[place.category];

  return (
    <PressableScale
      onPress={() => open(locationUrl(place))}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${category}. Open in Google Maps`}
      style={styles.card}
    >
      <View style={styles.icon}>
        <MapPin size={20} color={colors.onPrimary} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2}>
          {place.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {place.description ? `${category} · ${place.description}` : category}
        </Text>
        <Text style={styles.hint}>Tap to open in Maps</Text>
      </View>
      <Button
        label="Directions"
        size="sm"
        onPress={() => open(directionsUrl(place))}
        accessibilityLabel={`Directions to ${place.name} in Google Maps`}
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

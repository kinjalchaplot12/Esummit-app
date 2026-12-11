/**
 * Map — /map
 *   Header, "Venue Map" title, then one card per venue.
 *   Tapping a card opens Google Maps on that venue's coordinates (like a
 *   location shared in WhatsApp); "Directions" opens a route to it.
 *   No in-app map, so no map SDK or API key.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../src/components';
import { events, venues } from '../../src/data/placeholder';
import { VenueCard } from '../../src/features/map/VenueCard';
import { colors, fontFamily, fontSize, screenPadding, spacing, tabBarClearance } from '../../src/theme';

/** venueId → number of events there. */
const eventCount: Record<string, number> = {};
for (const e of events) eventCount[e.venueId] = (eventCount[e.venueId] ?? 0) + 1;

export default function MapScreen(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Header />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">
          Venue Map
        </Text>
        <Text style={styles.subtitle}>Tap a venue to see it in Google Maps.</Text>
        {venues.map((v) => (
          <VenueCard key={v.id} venue={v} eventCount={eventCount[v.id] ?? 0} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: {
    paddingHorizontal: screenPadding,
    paddingBottom: tabBarClearance,
    gap: spacing['3'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});

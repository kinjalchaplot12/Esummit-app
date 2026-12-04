/**
 * Map — /map
 *   Header, "Venue Map" title
 *   Campus map image: pinch to zoom, drag to pan, double-tap to zoom; venue pins
 *   Bottom card (above the tab bar): selected venue, "X events here",
 *   Directions (Google Maps) and its events (tap → /event/[id])
 *
 * `?venue=<venueId>` (Event Detail → "Open in map") pre-selects that venue and
 * centres the map on it. The param is consumed so the same link works again.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Header } from '../../src/components';
import { events, getVenue, venues } from '../../src/data/placeholder';
import type { SummitEvent, Venue } from '../../src/data/types';
import { CampusMap, type MapFocus } from '../../src/features/map/CampusMap';
import { VenueCard, eventsHereLabel } from '../../src/features/map/VenueCard';
import { colors, fontFamily, fontSize, screenPadding, spacing, tabBar } from '../../src/theme';

/** venueId → its events, by day then start time. */
const eventsByVenue: Record<string, SummitEvent[]> = {};
for (const e of [...events].sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime))) {
  (eventsByVenue[e.venueId] ??= []).push(e);
}

const pinLabel = (v: Venue) => `${v.name}, ${eventsHereLabel(eventsByVenue[v.id]?.length ?? 0)}`;

export default function MapScreen(): React.JSX.Element {
  const { venue: venueParam } = useLocalSearchParams<{ venue?: string }>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);

  useEffect(() => {
    if (!venueParam) return;
    if (getVenue(venueParam)) {
      setSelectedId(venueParam);
      setFocus({ venueId: venueParam, key: Date.now() });
    }
    router.setParams({ venue: undefined });
  }, [venueParam]);

  const selected = useMemo(() => (selectedId ? getVenue(selectedId) ?? null : null), [selectedId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Header />
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          Venue Map
        </Text>
        <CampusMap
          venues={venues}
          selectedId={selectedId}
          onSelect={setSelectedId}
          focus={focus}
          pinLabel={pinLabel}
        />
        <VenueCard venue={selected} events={selected ? eventsByVenue[selected.id] ?? [] : []} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: {
    flex: 1,
    paddingHorizontal: screenPadding,
    // Clear the floating tab bar (no scroll here, so less slack than tabBarClearance).
    paddingBottom: tabBar.height + tabBar.bottomInset + spacing['3'],
    gap: spacing['3'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
});

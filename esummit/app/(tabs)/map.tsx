/**
 * Map — /map
 *   Header, "Venue Map" title, then one card per campus place from
 *   GET /locations (mobile-api-v1.md §6.5, app-data-guide.md §6).
 *   Tapping a card opens Google Maps on that place (like a location shared in
 *   WhatsApp); "Directions" opens a route to it. No in-app map, no API key.
 *   Places are managed by organisers (app-only data), never hard-coded here.
 */

import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin } from 'lucide-react-native';
import { EmptyState, ErrorState, Header, Skeleton } from '../../src/components';
import { useTabBarClearance } from '../../src/components/TabBar';
import { useLocationsQuery } from '../../src/data/queries';
import { VenueCard } from '../../src/features/map/VenueCard';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../../src/theme';

export default function MapScreen(): React.JSX.Element {
  const { data: places, isPending, isError, refetch } = useLocationsQuery();
  const clearance = useTabBarClearance();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch().catch(() => undefined);
    setRefreshing(false);
  }, [refetch]);

  let body: React.ReactNode;
  if (isPending) {
    body = [0, 1, 2, 3].map((i) => <Skeleton key={i} height={88} borderRadius={radius.cardLg} />);
  } else if (isError) {
    body = <ErrorState title="Could not load places" onRetry={() => void refetch()} />;
  } else if (places.length === 0) {
    body = <EmptyState icon={MapPin} title="Places coming soon" message="Campus places will appear here." />;
  } else {
    body = places.map((p) => <VenueCard key={p.id} place={p} />);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: clearance }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <Text style={styles.title} accessibilityRole="header">
          Venue Map
        </Text>
        <Text style={styles.subtitle}>Tap a place to see it in Google Maps.</Text>
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: {
    paddingHorizontal: screenPadding,
    gap: spacing['3'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});

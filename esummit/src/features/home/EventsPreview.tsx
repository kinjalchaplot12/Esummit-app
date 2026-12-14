/**
 * EventsPreview — the last Home block: the title "Events" with "See all" on the
 * right (→ Events tab), then two featured event poster cards side by side.
 * Tapping a card opens its event page.
 *
 * The featured events are chosen by slug in FEATURED_EVENT_SLUGS (./featuredEvents.ts).
 * If one isn't in the list the API returns (e.g. on the schools track), its
 * place is filled with the first, then the last, event by date, so the block
 * never shows a gap. Skeleton cards while loading, retry on error, hidden when
 * there are no events.
 */

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ErrorState, EventCard, EventRowSkeleton, SectionHeader } from '../../components';
import { useEventsQuery } from '../../data/queries';
import { screenPadding, spacing } from '../../theme';
import { pickFeaturedEvents } from './featuredEvents';

export function EventsPreview(): React.JSX.Element | null {
  const { data: events, isPending, isError, refetch } = useEventsQuery();
  const featured = useMemo(() => (events ? pickFeaturedEvents(events) : []), [events]);

  if (!isPending && !isError && featured.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <SectionHeader title="Events" actionLabel="See all" onActionPress={() => router.push('/(tabs)/events')} />
      {isPending ? (
        <EventRowSkeleton />
      ) : isError ? (
        <ErrorState title="Could not load events" onRetry={() => void refetch()} style={styles.error} />
      ) : (
        <View style={styles.row}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.cell}>
              {featured[i] ? <EventCard event={featured[i]} /> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: screenPadding },
  row: { flexDirection: 'row', gap: spacing['3'] },
  cell: { flex: 1 },
  error: { paddingVertical: spacing['6'] },
});

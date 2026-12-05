/**
 * HappeningNow — two square EventCards side by side: the live event ("● LIVE")
 * then the next one ("Up next"), worked out from the current time. Before the
 * summit both cards are "Up next"; after the last event the section hides.
 * Skeleton cards while events load; a retry card if loading fails.
 */

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ErrorState, EventCard, EventRowSkeleton, SectionTitle } from '../../components';
import { useEventsQuery } from '../../data/queries';
import { happeningNow } from '../../lib/schedule';
import { useNow } from '../../lib/useNow';
import { spacing } from '../../theme';

export function HappeningNow(): React.JSX.Element | null {
  const now = useNow(30_000);
  const { data: events, isPending, isError, refetch } = useEventsQuery();
  const slots = useMemo(() => (events ? happeningNow(events, now) : []), [events, now]);

  if (!isPending && !isError && slots.length === 0) return null;

  return (
    <View>
      <SectionTitle
        title="Happening now"
        actionLabel="See all"
        onActionPress={() => router.push('/(tabs)/events')}
      />
      {isPending ? (
        <EventRowSkeleton />
      ) : isError ? (
        <ErrorState
          title="Could not load events"
          onRetry={() => void refetch()}
          style={styles.error}
        />
      ) : (
        <View style={styles.row}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.cell}>
              {slots[i] ? <EventCard event={slots[i].event} status={slots[i].status} /> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['3'] },
  cell: { flex: 1 },
  error: { paddingVertical: spacing['6'] },
});

/**
 * HappeningNow — two square EventCards side by side: the live event ("● LIVE")
 * then the next one ("Up next"), worked out from the current time. Before the
 * summit both cards are "Up next"; after the last event the section hides.
 */

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { EventCard, SectionTitle } from '../../components';
import { events } from '../../data/placeholder';
import { happeningNow } from '../../lib/schedule';
import { useNow } from '../../lib/useNow';
import { spacing } from '../../theme';

export function HappeningNow(): React.JSX.Element | null {
  const now = useNow(30_000);
  const slots = useMemo(() => happeningNow(events, now), [now]);

  if (slots.length === 0) return null;

  return (
    <View>
      <SectionTitle
        title="Happening now"
        actionLabel="See all"
        onActionPress={() => router.push('/(tabs)/events')}
      />
      <View style={styles.row}>
        {[0, 1].map((i) => (
          <View key={i} style={styles.cell}>
            {slots[i] ? <EventCard event={slots[i].event} status={slots[i].status} /> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['3'] },
  cell: { flex: 1 },
});

/**
 * Events — /events
 *   Header (from TabScreen), "Events" title, search (name / venue)
 *   Day tabs: Day 1 / Day 2 / Day 3 with dates (selected = primary)
 *   2-column grid of square EventCards → /event/[id]
 *   Skeleton grid while loading, empty / error states, pull-to-refresh.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarX2, Search, SearchX, X } from 'lucide-react-native';
import {
  EmptyState,
  ErrorState,
  EventCard,
  EventGridSkeleton,
  Input,
  SegmentedTabs,
  TabScreen,
  type SegmentOption,
} from '../../src/components';
import { summit } from '../../src/data/placeholder';
import { useEventsQuery } from '../../src/data/queries';
import type { SummitDay } from '../../src/data/types';
import { formatDayMonth } from '../../src/lib/format';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { colors, fontFamily, fontSize, spacing } from '../../src/theme';

const DAY_OPTIONS: SegmentOption<SummitDay>[] = summit.days.map((d, i) => ({
  value: (i + 1) as SummitDay,
  label: d.label,
  sublabel: formatDayMonth(d.date),
}));

const GUTTER = spacing['3'];

export default function EventsScreen(): React.JSX.Element {
  const [day, setDay] = useState<SummitDay>(1);
  const [query, setQuery] = useState('');
  const { data: events, isPending, isError, refetch } = useEventsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  const trimmed = query.trim();
  const list = useMemo(() => {
    const q = trimmed.toLowerCase();
    return (events ?? [])
      .filter((e) => e.day === day)
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, day, trimmed]);

  let body: React.ReactNode;
  if (isPending) {
    body = <EventGridSkeleton count={6} />;
  } else if (isError) {
    body = <ErrorState title="Could not load events" onRetry={() => void refetch()} />;
  } else if (list.length === 0) {
    body = trimmed ? (
      <EmptyState
        icon={SearchX}
        title="No events found"
        message={`Nothing on Day ${day} matches “${trimmed}”. Try another name or venue.`}
        actionLabel="Clear search"
        onAction={() => setQuery('')}
      />
    ) : (
      <EmptyState icon={CalendarX2} title="No events found" message={`Nothing is scheduled for Day ${day} yet.`} />
    );
  } else {
    body = (
      <View style={styles.grid}>
        {list.map((e) => (
          <View key={e.id} style={styles.cell}>
            <EventCard event={e} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <TabScreen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.title} accessibilityRole="header">
        Events
      </Text>

      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search events or venues"
        accessibilityLabel="Search events by name or venue"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        leftIcon={<Search size={18} color={colors.textMuted} strokeWidth={2} />}
        rightIcon={
          query ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={12}
            >
              <X size={18} color={colors.textMuted} strokeWidth={2} />
            </Pressable>
          ) : undefined
        }
      />

      <SegmentedTabs options={DAY_OPTIONS} value={day} onChange={setDay} />

      {body}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  // 12px gutter: 6px padding per cell, cancelled at the outer edges.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

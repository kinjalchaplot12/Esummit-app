/**
 * Events — /events (mobile-app-guide.md §5.1)
 *   Header (from TabScreen), "Events" title, search (name / venue)
 *   When: All · Day 1 · Day 2 · Other dates · Coming soon (date TBA)
 *   Show: All · Registered · Open (registration open)
 *   2-column grid of square EventCards → /event/[slug]
 *   Events come from GET /events (all pages), in the server's date order.
 *   Skeleton grid while loading, empty / error states, pull-to-refresh.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarX2, Search, SearchX, X } from 'lucide-react-native';
import {
  Chip,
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
import type { AppEvent } from '../../src/features/events/model';
import { errorMessage } from '../../src/lib/errors';
import { formatDayMonth } from '../../src/lib/format';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectIsLoggedIn, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, fontSize, spacing } from '../../src/theme';

type When = 'all' | 1 | 2 | 3 | 'other' | 'tba';
type Show = 'all' | 'registered' | 'open';

const GUTTER = spacing['3'];

function matchesWhen(e: AppEvent, when: When): boolean {
  if (when === 'all') return true;
  if (when === 'tba') return e.dateTba;
  if (when === 'other') return !e.dateTba && e.day === null;
  return e.day === when;
}

export default function EventsScreen(): React.JSX.Element {
  const [when, setWhen] = useState<When>('all');
  const [show, setShow] = useState<Show>('all');
  const [query, setQuery] = useState('');
  const signedIn = useAuthStore(selectIsLoggedIn);
  const { data: events, isPending, isError, error, refetch } = useEventsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  const whenOptions = useMemo(() => {
    const list = events ?? [];
    const opts: { value: When; label: string }[] = [{ value: 'all', label: 'All' }];
    summit.days.forEach((d, i) =>
      opts.push({ value: (i + 1) as 1 | 2 | 3, label: `${d.label} · ${formatDayMonth(d.date)}` }),
    );
    if (list.some((e) => !e.dateTba && e.day === null)) opts.push({ value: 'other', label: 'Other dates' });
    if (list.some((e) => e.dateTba)) opts.push({ value: 'tba', label: 'Coming soon' });
    return opts;
  }, [events]);

  const showOptions: SegmentOption<Show>[] = signedIn
    ? [
        { value: 'all', label: 'All' },
        { value: 'registered', label: 'Registered' },
        { value: 'open', label: 'Open' },
      ]
    : [
        { value: 'all', label: 'All' },
        { value: 'open', label: 'Open for registration' },
      ];

  const trimmed = query.trim();
  const list = useMemo(() => {
    const q = trimmed.toLowerCase();
    return (events ?? [])
      .filter((e) => matchesWhen(e, when))
      .filter((e) => (show === 'registered' ? e.isRegistered : show === 'open' ? e.registrationOpen : true))
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  }, [events, when, show, trimmed]);

  let body: React.ReactNode;
  if (isPending) {
    body = <EventGridSkeleton count={6} />;
  } else if (isError) {
    body = (
      <ErrorState
        title="Could not load events"
        message={errorMessage(error, "Couldn't load. Check your connection.")}
        onRetry={() => void refetch()}
      />
    );
  } else if (list.length === 0) {
    body = trimmed ? (
      <EmptyState
        icon={SearchX}
        title="No events found"
        message={`Nothing matches “${trimmed}”. Try another name or venue.`}
        actionLabel="Clear search"
        onAction={() => setQuery('')}
      />
    ) : (
      <EmptyState
        icon={CalendarX2}
        title={events?.length ? 'No events here' : 'No events yet'}
        message={
          show === 'registered'
            ? 'Events you register for show up here.'
            : events?.length
              ? 'Try another day or filter.'
              : 'Events will appear here once they are announced.'
        }
      />
    );
  } else {
    body = (
      <View style={styles.grid}>
        {list.map((e) => (
          <View key={e.id} style={styles.cell}>
            <EventCard event={e} showDate={when === 'all' || when === 'other'} />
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroller}
      >
        {whenOptions.map((o) => (
          <Chip key={String(o.value)} label={o.label} selected={when === o.value} onPress={() => setWhen(o.value)} />
        ))}
      </ScrollView>

      <SegmentedTabs
        options={showOptions}
        value={showOptions.some((o) => o.value === show) ? show : 'all'}
        onChange={setShow}
      />

      {body}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  chipsScroller: { marginHorizontal: -spacing['5'] },
  chips: { gap: spacing['2'], paddingHorizontal: spacing['5'] },
  // 12px gutter: 6px padding per cell, cancelled at the outer edges.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

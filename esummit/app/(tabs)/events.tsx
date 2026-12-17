/**
 * Events — /events (mobile-app-guide.md §5.1)
 *   Title bar ("Events" + logo), filled search (name / venue)
 *   When: date tiles All / 16 Day 1 / 17 Day 2 / Other dates / Soon (date TBA)
 *   Count on the left; Show on the right as underline tabs: All / Registered / Open
 *   2-column grid of poster EventCards (gutter 12) → /event/[slug]
 *   Events come from GET /events (all pages), in the server's date order.
 *   Skeleton grid while loading, empty / error states, pull-to-refresh.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarX2, Search, SearchX, X } from 'lucide-react-native';
import {
  DateTiles,
  EmptyState,
  ErrorState,
  EventCard,
  EventGridSkeleton,
  Input,
  SlideSwitch,
  TabScreen,
  TitleBar,
  UnderlineTabs,
  type DateTileOption,
  type UnderlineTabOption,
} from '../../src/components';
import { summit } from '../../src/data/placeholder';
import { useEventsQuery } from '../../src/data/queries';
import { eventGroup, type EventGroup } from '../../src/features/events/groups';
import type { AppEvent } from '../../src/features/events/model';
import { errorMessage } from '../../src/lib/errors';
import { formatDayMonth } from '../../src/lib/format';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectIsLoggedIn, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, iconStroke, spacing } from '../../src/theme';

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
  const [group, setGroup] = useState<EventGroup>('flagship');
  const [show, setShow] = useState<Show>('all');
  const [query, setQuery] = useState('');
  const signedIn = useAuthStore(selectIsLoggedIn);
  const { data: events, isPending, isError, error, refetch } = useEventsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  const groupLabels: { value: EventGroup; label: string }[] = [
    { value: 'flagship', label: 'Flagship events' },
    { value: 'speaker', label: 'Speaker Sessions' },
    { value: 'fun', label: 'Fun events' },
    { value: 'other', label: 'Other events' },
  ];
  const availableGroups = groupLabels.filter(({ value }) => (events ?? []).some((event) => eventGroup(event) === value));
  const activeGroup = availableGroups.some(({ value }) => value === group) ? group : availableGroups[0]?.value ?? group;
  const groupedEvents = useMemo(
    () => (events ?? []).filter((event) => eventGroup(event) === activeGroup),
    [events, activeGroup],
  );

  // Same options as before, drawn as date tiles: the day numbers come from the summit days.
  const whenOptions = useMemo(() => {
    const list = groupedEvents;
    const opts: DateTileOption<When>[] = [
      {
        value: 'all',
        big: 'All',
        small: events ? `${list.length} ${list.length === 1 ? 'event' : 'events'}` : undefined,
        accessibilityLabel: 'All events',
      },
    ];
    summit.days.forEach((d, i) =>
      opts.push({
        value: (i + 1) as 1 | 2 | 3,
        big: String(Number(d.date.slice(8, 10))),
        small: d.label,
        accessibilityLabel: `${d.label}, ${formatDayMonth(d.date)}`,
      }),
    );
    if (list.some((e) => !e.dateTba && e.day === null)) {
      opts.push({ value: 'other', big: 'Other', small: 'dates', accessibilityLabel: 'Other dates' });
    }
    if (list.some((e) => e.dateTba)) {
      opts.push({ value: 'tba', big: 'Soon', small: 'to open', accessibilityLabel: 'Coming soon' });
    }
    return opts;
  }, [events, groupedEvents]);

  const showOptions: UnderlineTabOption<Show>[] = signedIn
    ? [
        { value: 'all', label: 'All' },
        { value: 'registered', label: 'Registered' },
        { value: 'open', label: 'Open' },
      ]
    : [
        { value: 'all', label: 'All' },
        { value: 'open', label: 'Open' },
      ];

  const trimmed = query.trim();
  const list = useMemo(() => {
    const q = trimmed.toLowerCase();
    return groupedEvents
      .filter((e) => matchesWhen(e, when))
      .filter((e) => (show === 'registered' ? e.isRegistered : show === 'open' ? e.registrationOpen : true))
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  }, [groupedEvents, when, show, trimmed]);

  // Filter changes slide the grid in; loading → loaded fades it in (search typing doesn't animate).
  const loadState = isPending ? 'loading' : isError ? 'error' : 'ready';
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
              ? 'Try another section, day or filter.'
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
    <TabScreen
      header={<TitleBar title="Events" />}
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <Input
        filled
        value={query}
        onChangeText={setQuery}
        placeholder="Search events or venues"
        accessibilityLabel="Search events by name or venue"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        leftIcon={<Search size={18} color={colors.textTertiary} strokeWidth={iconStroke} />}
        rightIcon={
          query ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={13}
            >
              <X size={18} color={colors.textTertiary} strokeWidth={iconStroke} />
            </Pressable>
          ) : undefined
        }
      />

      {availableGroups.length > 0 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupTabs} accessibilityRole="tablist">
        {availableGroups.map(({ value, label }) => <Pressable
          key={value}
          onPress={() => { setGroup(value); setWhen('all'); }}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeGroup === value }}
          style={[styles.groupTab, activeGroup === value && styles.groupTabSelected]}
        >
          <Text style={[styles.groupTabText, activeGroup === value && styles.groupTabTextSelected]}>{label}</Text>
        </Pressable>)}
      </ScrollView> : null}

      <DateTiles options={whenOptions} value={when} onChange={setWhen} />

      <View style={styles.countRow}>
        <Text style={styles.count}>
          {isPending ? ' ' : `${list.length} ${list.length === 1 ? 'event' : 'events'}`}
        </Text>
        <UnderlineTabs
          options={showOptions}
          value={showOptions.some((o) => o.value === show) ? show : 'all'}
          onChange={setShow}
        />
      </View>

      <SlideSwitch
        switchKey={`${loadState}:${activeGroup}:${when}:${show}`}
        index={['flagship', 'speaker', 'fun', 'other'].indexOf(activeGroup) * 100 + whenOptions.findIndex((o) => o.value === when) * 10 + showOptions.findIndex((o) => o.value === show)}
      >
        {body}
      </SlideSwitch>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['2'] },
  groupTabs: { gap: spacing['2'], paddingVertical: spacing['2'] },
  groupTab: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing['4'], borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider },
  groupTabSelected: { backgroundColor: colors.surfaceRaised, borderColor: colors.accentText },
  groupTabText: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: colors.textSecondary },
  groupTabTextSelected: { color: colors.text },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    marginBottom: spacing['3'],
  },
  count: { fontFamily: fontFamily.bodyMedium, fontSize: 13.5, color: colors.textSecondary },
  // 12px gutter: 6px padding per cell, cancelled at the outer edges.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

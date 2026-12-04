/**
 * My events — /my-events?list=registered|saved
 *   Opened from Profile. 2-column EventCard grid of the user's registered or
 *   bookmarked events, by day then start time.
 *   Skeleton while the list loads, empty / error states.
 */

import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Bookmark, CalendarPlus } from 'lucide-react-native';
import {
  EmptyState,
  ErrorState,
  EventCard,
  EventGridSkeleton,
  IconButton,
} from '../src/components';
import { useEventsQuery } from '../src/data/queries';
import { useBookmarkStore } from '../src/store/bookmarkStore';
import { useRegistrationStore } from '../src/store/registrationStore';
import { colors, fontFamily, fontSize, screenPadding, spacing } from '../src/theme';

const GUTTER = spacing['3'];

export default function MyEventsScreen(): React.JSX.Element {
  const { list } = useLocalSearchParams<{ list?: string }>();
  const saved = list === 'saved';

  const savedIds = useBookmarkStore((s) => s.ids);
  const bookmarksHydrated = useBookmarkStore((s) => s.hydrated);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const registeredIds = useRegistrationStore((s) => s.ids);
  const registrationsHydrated = useRegistrationStore((s) => s.hydrated);
  const hydrateRegistrations = useRegistrationStore((s) => s.hydrate);
  const { data: events, isPending, isError, refetch } = useEventsQuery();

  useEffect(() => {
    void hydrateBookmarks();
    void hydrateRegistrations();
  }, [hydrateBookmarks, hydrateRegistrations]);

  const ids = saved ? savedIds : registeredIds;
  const hydrated = saved ? bookmarksHydrated : registrationsHydrated;
  const items = useMemo(
    () =>
      (events ?? [])
        .filter((e) => ids.includes(e.id))
        .sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime)),
    [events, ids],
  );

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));
  const title = saved ? 'Saved events' : 'Registered events';
  const browse = () => router.push('/(tabs)/events');

  let body: React.ReactNode;
  if (isPending || !hydrated) {
    body = <EventGridSkeleton />;
  } else if (isError) {
    body = <ErrorState title="Could not load your events" onRetry={() => void refetch()} />;
  } else if (items.length === 0) {
    body = saved ? (
      <EmptyState
        icon={Bookmark}
        title="No saved events"
        message="Tap the bookmark on any event to keep it here. We will remind you 15 minutes before it starts."
        actionLabel="Browse events"
        onAction={browse}
      />
    ) : (
      <EmptyState
        icon={CalendarPlus}
        title="No registered events"
        message="Events you register for show up here, with a reminder 15 minutes before each one."
        actionLabel="Browse events"
        onAction={browse}
      />
    );
  } else {
    body = (
      <View style={styles.grid}>
        {items.map((e) => (
          <View key={e.id} style={styles.cell}>
            <EventCard event={e} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['2'],
  },
  title: { flex: 1, fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text },
  content: { padding: screenPadding },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

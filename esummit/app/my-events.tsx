/**
 * My events — /my-events?list=registered|saved
 *   Opened from Profile. 2-column EventCard grid of the user's registered or
 *   bookmarked events, by day then start time.
 */

import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { EventCard, IconButton } from '../src/components';
import { events } from '../src/data/placeholder';
import { useBookmarkStore } from '../src/store/bookmarkStore';
import { useRegistrationStore } from '../src/store/registrationStore';
import { colors, fontFamily, fontSize, screenPadding, spacing } from '../src/theme';

const GUTTER = spacing['3'];

export default function MyEventsScreen(): React.JSX.Element {
  const { list } = useLocalSearchParams<{ list?: string }>();
  const saved = list === 'saved';

  const savedIds = useBookmarkStore((s) => s.ids);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const registeredIds = useRegistrationStore((s) => s.ids);
  const hydrateRegistrations = useRegistrationStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateBookmarks();
    void hydrateRegistrations();
  }, [hydrateBookmarks, hydrateRegistrations]);

  const ids = saved ? savedIds : registeredIds;
  const items = useMemo(
    () =>
      events
        .filter((e) => ids.includes(e.id))
        .sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime)),
    [ids],
  );

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));
  const title = saved ? 'Saved events' : 'Registered events';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {items.length > 0 ? (
          <View style={styles.grid}>
            {items.map((e) => (
              <View key={e.id} style={styles.cell}>
                <EventCard event={e} />
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>
            {saved
              ? 'No saved events yet. Tap the bookmark on an event to save it.'
              : 'You have not registered for any events yet.'}
          </Text>
        )}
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
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text },
  content: { padding: screenPadding },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
  empty: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing['8'],
  },
});

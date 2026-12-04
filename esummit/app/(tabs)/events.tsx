/**
 * Events — /events
 *   Header (from TabScreen), "Events" title, search (name / venue)
 *   Day tabs: Day 1 / Day 2 / Day 3 with dates (selected = primary)
 *   2-column grid of square EventCards → /event/[id]
 */

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { EventCard, Input, SegmentedTabs, TabScreen, type SegmentOption } from '../../src/components';
import { events, summit } from '../../src/data/placeholder';
import type { SummitDay } from '../../src/data/types';
import { formatDayMonth } from '../../src/lib/format';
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

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => e.day === day)
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [day, query]);

  return (
    <TabScreen contentStyle={styles.content}>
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

      {list.length > 0 ? (
        <View style={styles.grid}>
          {list.map((e) => (
            <View key={e.id} style={styles.cell}>
              <EventCard event={e} />
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>
          {query.trim() ? `No events on Day ${day} match “${query.trim()}”.` : `No events on Day ${day} yet.`}
        </Text>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  // 12px gutter: 6px padding per cell, cancelled at the outer edges.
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

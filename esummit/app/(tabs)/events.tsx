/**
 * Events — /events (PLACEHOLDER LAYOUT: replaced when the Events screen spec arrives)
 * Day tabs + category chips + square card grid.
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, EventCard, SegmentedTabs, TabScreen, type SegmentOption } from '../../src/components';
import { events, summit } from '../../src/data/placeholder';
import type { EventCategory, SummitDay } from '../../src/data/types';
import { colors, fontFamily, fontSize, screenPadding, spacing } from '../../src/theme';

const DAY_OPTIONS: SegmentOption<SummitDay>[] = summit.days.map((d, i) => ({
  value: (i + 1) as SummitDay,
  label: d.label,
}));

const GUTTER = spacing['3'];

const CATEGORIES: EventCategory[] = ['Competition', 'Talk', 'Workshop', 'Expo', 'Networking', 'Ceremony'];

export default function EventsScreen(): React.JSX.Element {
  const [day, setDay] = useState<SummitDay>(1);
  const [category, setCategory] = useState<EventCategory | null>(null);

  const list = useMemo(
    () => events.filter((e) => e.day === day && (!category || e.category === category)),
    [day, category],
  );

  return (
    <TabScreen>
      <Text style={styles.title}>Events</Text>
      <SegmentedTabs options={DAY_OPTIONS} value={day} onChange={setDay} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={styles.chipsContent}
      >
        <Chip label="All" selected={!category} onPress={() => setCategory(null)} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {list.map((e) => (
          <View key={e.id} style={styles.cell}>
            <EventCard event={e} />
          </View>
        ))}
      </View>
      {list.length === 0 ? <Text style={styles.empty}>No events in this category on this day.</Text> : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['3xl'],
    color: colors.text,
    marginBottom: spacing['4'],
  },
  chips: { marginHorizontal: -screenPadding, marginVertical: spacing['4'] },
  chipsContent: { paddingHorizontal: screenPadding, gap: spacing['2'] },
  // 12px gutter: 6px padding per cell, cancelled at the outer edges.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
  empty: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted, textAlign: 'center' },
});

/**
 * PeopleScreen — the Speakers and Investors list screens (app-update-1.17.md §1–2).
 *   Back button, logo, title
 *   Tabs: This year | Past (only when both groups have people); ?tab=past opens on Past
 *   2-column grid of PersonTiles in the organisers' order; tap → bio sheet
 *   Loading skeleton, retry on error, "announced soon" when empty
 */

import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, type LucideIcon } from 'lucide-react-native';
import {
  EmptyState,
  ErrorState,
  IconButton,
  LogoBox,
  SegmentedTabs,
  SpeakerGridSkeleton,
  type SegmentOption,
} from '../../components';
import type { Person } from '../../lib/schemas';
import { usePullToRefresh } from '../../lib/usePullToRefresh';
import { colors, fontFamily, fontSize, screenPadding, spacing } from '../../theme';
import { PersonSheet, PersonTile } from './PersonViews';

type Tab = 'current' | 'past';

interface PeopleScreenProps {
  title: string;
  /** e.g. "Past speakers". */
  pastLabel: string;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  query: {
    data: Person[] | undefined;
    isPending: boolean;
    isError: boolean;
    refetch: () => Promise<unknown>;
  };
}

const GUTTER = spacing['3'];

export function PeopleScreen({ title, pastLabel, emptyIcon, emptyTitle, query }: PeopleScreenProps) {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'past' ? 'past' : 'current');
  const [open, setOpen] = useState<Person | null>(null);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  const all = query.data ?? [];
  const current = all.filter((p) => !p.isPast);
  const past = all.filter((p) => p.isPast);
  const showTabs = current.length > 0 && past.length > 0;
  // Only one group exists: show that one, whatever the tab says.
  const list = showTabs ? (tab === 'current' ? current : past) : current.length > 0 ? current : past;
  const onlyPast = !showTabs && current.length === 0 && past.length > 0;

  const tabs: SegmentOption<Tab>[] = [
    { value: 'current', label: 'This year' },
    { value: 'past', label: pastLabel },
  ];

  let body: React.ReactNode;
  if (query.isPending) {
    body = <SpeakerGridSkeleton />;
  } else if (query.isError) {
    body = <ErrorState title={`Could not load ${title.toLowerCase()}`} onRetry={() => void query.refetch()} />;
  } else if (all.length === 0) {
    body = <EmptyState icon={emptyIcon} title={emptyTitle} message="They'll be announced soon." />;
  } else {
    body = (
      <>
        {showTabs ? <SegmentedTabs options={tabs} value={tab} onChange={setTab} /> : null}
        {onlyPast ? <Text style={styles.note}>{pastLabel} from earlier E-Summits. This year's will be announced soon.</Text> : null}
        <View style={styles.grid}>
          {list.map((p) => (
            <View key={p.id} style={styles.cell}>
              <PersonTile person={p} onPress={() => setOpen(p)} width="100%" />
            </View>
          ))}
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <LogoBox />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {body}
      </ScrollView>
      <PersonSheet person={open} onClose={() => setOpen(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['2'],
  },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing['10'], gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  note: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

/**
 * PeopleScreen — the Speakers and Investors list screens (app-update-1.17.md §1–2,
 * ui-redesign-v2-spec.md §5 "Speakers").
 *   Back button, then the big title
 *   Underline tabs: This year | Past (only when both groups have people); ?tab=past opens on Past
 *   "Only past" note in a surface box when this year's aren't announced yet
 *   2-column grid of 3:4 PersonTiles in the organisers' order; tap → bio sheet
 *   Loading skeleton, retry on error, "announced soon" when empty
 */

import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Info, type LucideIcon } from 'lucide-react-native';
import {
  BackTitle,
  EmptyState,
  ErrorState,
  SpeakerGridSkeleton,
  UnderlineTabs,
  type UnderlineTabOption,
  SlideSwitch,
} from '../../components';
import type { Person } from '../../lib/schemas';
import { usePullToRefresh } from '../../lib/usePullToRefresh';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../theme';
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
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>(params.tab === 'past' ? 'past' : 'current');
  const [open, setOpen] = useState<Person | null>(null);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const all = query.data ?? [];
  const current = all.filter((p) => !p.isPast);
  const past = all.filter((p) => p.isPast);
  const showTabs = current.length > 0 && past.length > 0;
  // Only one group exists: show that one, whatever the tab says.
  const list = showTabs ? (tab === 'current' ? current : past) : current.length > 0 ? current : past;
  const onlyPast = !showTabs && current.length === 0 && past.length > 0;

  const tabs: UnderlineTabOption<Tab>[] = [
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
        {showTabs ? (
          <View style={styles.tabs}>
            <UnderlineTabs options={tabs} value={tab} onChange={setTab} />
          </View>
        ) : null}
        {onlyPast ? (
          <View style={styles.note}>
            <Info size={18} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.noteText}>
              {pastLabel} from earlier E-Summits. This year's will be announced soon.
            </Text>
          </View>
        ) : null}
        <SlideSwitch switchKey={tab} index={tab === 'current' ? 0 : 1}>
          <View style={styles.grid}>
            {list.map((p) => (
              <View key={p.id} style={styles.cell}>
                <PersonTile person={p} onPress={() => setOpen(p)} />
              </View>
            ))}
          </View>
        </SlideSwitch>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['10'] }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accentText}
            colors={[colors.accentText]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <BackTitle title={title} />
        <View style={styles.content}>{body}</View>
      </ScrollView>
      <PersonSheet person={open} onClose={() => setOpen(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingTop: spacing['4'], gap: spacing['4'] },
  tabs: { borderBottomWidth: 1, borderBottomColor: colors.divider, marginTop: -spacing['2'] },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing['3'],
    backgroundColor: colors.surface,
    borderRadius: radius.tile,
    padding: spacing['4'],
  },
  noteText: { flex: 1, fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

/**
 * Sponsors — /sponsors (GET /sponsors, mobile-api-v1.md §6.2, app-update-1.17.md §3)
 *   This year's sponsors grouped by `tier` (in the API's order; no tier → "Partners"),
 *   then one "Past sponsors" group without tiers. Each group: a section header + a
 *   2-column grid of white logo tiles; tapping one opens its website when there is one.
 */

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Handshake } from 'lucide-react-native';
import { BackTitle, EmptyState, ErrorState, SectionHeader, Skeleton } from '../src/components';
import { useSponsorsQuery } from '../src/data/queries';
import { SponsorLogo } from '../src/features/people/PersonViews';
import type { Sponsor } from '../src/lib/schemas';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { colors, radius, screenPadding, spacing } from '../src/theme';

const GUTTER = spacing['3'];

/** Groups in the order each tier first appears; sponsors keep the API order. */
function byTier(list: Sponsor[]): { tier: string; sponsors: Sponsor[] }[] {
  const groups = new Map<string, Sponsor[]>();
  for (const s of list) {
    const tier = s.tier?.trim() || 'Partners';
    groups.set(tier, [...(groups.get(tier) ?? []), s]);
  }
  return [...groups].map(([tier, sponsors]) => ({ tier, sponsors }));
}

export default function SponsorsScreen(): React.JSX.Element {
  const { data, isPending, isError, refetch } = useSponsorsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  const insets = useSafeAreaInsets();

  let body: React.ReactNode;
  if (isPending) {
    body = (
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.cell}>
            <Skeleton height={84} borderRadius={radius.tile} />
          </View>
        ))}
      </View>
    );
  } else if (isError) {
    body = <ErrorState title="Could not load sponsors" onRetry={() => void refetch()} />;
  } else if (data.length === 0) {
    body = <EmptyState icon={Handshake} title="No sponsors available" message="No partners are visible in the app right now." />;
  } else {
    const groups = [
      ...byTier(data.filter((s) => !s.isPast)),
      ...(data.some((s) => s.isPast) ? [{ tier: 'Past sponsors', sponsors: data.filter((s) => s.isPast) }] : []),
    ];
    body = groups.map((g) => (
      <View key={g.tier} style={styles.group}>
        <SectionHeader title={g.tier} />
        <View style={styles.grid}>
          {g.sponsors.map((s) => (
            <View key={s.id} style={styles.cell}>
              <SponsorLogo sponsor={s} />
            </View>
          ))}
        </View>
      </View>
    ));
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
        <BackTitle title="Sponsors" />
        <View style={styles.content}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingTop: spacing['5'], gap: 28 },
  group: {},
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
});

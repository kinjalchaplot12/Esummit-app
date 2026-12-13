/**
 * Sponsors — /sponsors (GET /sponsors, mobile-api-v1.md §6.2, app-update-1.17.md §3)
 *   This year's sponsors grouped by `tier` (in the API's order; no tier → "Partners"),
 *   then one "Past partners" group without tiers.
 *   Square logo boxes in a 3-column grid; tapping one opens its website when there is one.
 */

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Handshake } from 'lucide-react-native';
import { EmptyState, ErrorState, IconButton, LogoBox, Skeleton } from '../src/components';
import { useSponsorsQuery } from '../src/data/queries';
import { SponsorLogo } from '../src/features/people/PersonViews';
import type { Sponsor } from '../src/lib/schemas';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../src/theme';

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
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  let body: React.ReactNode;
  if (isPending) {
    body = (
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.cell}>
            <View style={styles.square}>
              <Skeleton height="100%" borderRadius={radius.md} />
            </View>
          </View>
        ))}
      </View>
    );
  } else if (isError) {
    body = <ErrorState title="Could not load sponsors" onRetry={() => void refetch()} />;
  } else if (data.length === 0) {
    body = <EmptyState icon={Handshake} title="No sponsors yet" message="Our partners will be announced soon." />;
  } else {
    const groups = [
      ...byTier(data.filter((s) => !s.isPast)),
      ...(data.some((s) => s.isPast) ? [{ tier: 'Past partners', sponsors: data.filter((s) => s.isPast) }] : []),
    ];
    body = groups.map((g) => (
      <View key={g.tier} style={styles.group}>
        <Text style={styles.groupTitle} accessibilityRole="header">
          {g.tier}
        </Text>
        <View style={styles.grid}>
          {g.sponsors.map((s) => (
            <View key={s.id} style={styles.cell}>
              <SponsorLogo sponsor={s} width="100%" />
            </View>
          ))}
        </View>
      </View>
    ));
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
          Sponsors
        </Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['2'],
  },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing['10'], gap: spacing['5'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  group: { gap: spacing['3'] },
  groupTitle: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.lg, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '33.333%', padding: GUTTER / 2 },
  square: { aspectRatio: 1 },
});

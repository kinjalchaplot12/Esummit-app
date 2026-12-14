/**
 * Campus — /map (the tab label stays "Map")
 *   Title bar ("Campus" + logo), search (name / description),
 *   five filter tiles: All / Venues / Food / Help / Stay,
 *   then the list name + count and ONE list of places from GET /locations
 *   (mobile-api-v1.md §6.5, app-data-guide.md §6), in the server's displayOrder.
 *   "All" is never split into category sections; a tile only filters the same list.
 *   Tapping a place opens Google Maps on it (like a location shared in WhatsApp);
 *   the Navigation button opens a route to it. No in-app map, no API key.
 *   Places are managed by organisers (app-only data), never hard-coded here.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BedDouble,
  Landmark,
  LayoutGrid,
  LifeBuoy,
  MapPin,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import {
  DateTiles,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  TabScreen,
  TitleBar,
  type DateTileOption,
  SlideSwitch,
} from '../../src/components';
import { useLocationsQuery } from '../../src/data/queries';
import { VenueRow } from '../../src/features/map/VenueCard';
import type { CampusLocation, LocationCategory } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { colors, fontFamily, iconStroke, radius, spacing, typography } from '../../src/theme';

type Filter = 'all' | 'venues' | 'food' | 'help' | 'stay';

const FILTERS: (DateTileOption<Filter> & {
  title: string;
  categories: LocationCategory[] | null;
})[] = [
  {
    value: 'all',
    icon: LayoutGrid,
    small: 'All',
    title: 'All places',
    categories: null,
    accessibilityLabel: 'All places',
  },
  { value: 'venues', icon: Landmark, small: 'Venues', title: 'Venues', categories: ['VENUE'] },
  { value: 'food', icon: UtensilsCrossed, small: 'Food', title: 'Food', categories: ['FOOD'] },
  {
    value: 'help',
    icon: LifeBuoy,
    small: 'Help',
    title: 'Help and safety',
    categories: ['HELP_DESK', 'MEDICAL'],
    accessibilityLabel: 'Help desk and medical',
  },
  { value: 'stay', icon: BedDouble, small: 'Stay', title: 'Stay', categories: ['HOSTEL'] },
];

export default function MapScreen(): React.JSX.Element {
  const { data: places, isPending, isError, refetch } = useLocationsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const active = FILTERS.find((f) => f.value === filter)!;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (places ?? []).filter(
      (p: CampusLocation) =>
        (active.categories === null || active.categories.includes(p.category)) &&
        (!q || p.name.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q)),
    );
  }, [places, active, query]);

  let body: React.ReactNode;
  if (isPending) {
    body = (
      <View style={styles.list}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.skeletonRow}>
            <Skeleton width={20} height={20} borderRadius={radius.sm} />
            <View style={styles.skeletonText}>
              <Skeleton width="55%" height={14} />
              <Skeleton width="80%" height={11} />
            </View>
            <Skeleton width={44} height={44} borderRadius={22} />
          </View>
        ))}
      </View>
    );
  } else if (isError) {
    body = <ErrorState title="Could not load places" onRetry={() => void refetch()} />;
  } else if (places.length === 0) {
    body = (
      <EmptyState
        icon={MapPin}
        title="Places coming soon"
        message="Campus places will appear here."
      />
    );
  } else if (list.length === 0) {
    body = query.trim() ? (
      <EmptyState icon={Search} title="No places found" message="Try another name." />
    ) : (
      <EmptyState icon={active.icon ?? MapPin} title="No places here yet" />
    );
  } else {
    body = (
      <View style={styles.list}>
        {list.map((p, i) => (
          <VenueRow key={p.id} place={p} last={i === list.length - 1} />
        ))}
      </View>
    );
  }

  return (
    <TabScreen
      header={<TitleBar title="Campus" />}
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <Input
        filled
        value={query}
        onChangeText={setQuery}
        placeholder="Search places"
        accessibilityLabel="Search places by name or description"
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

      <DateTiles options={FILTERS} value={filter} onChange={setFilter} height={72} stretch />

      <SlideSwitch
        switchKey={`${isPending ? 'loading' : isError ? 'error' : 'ready'}:${filter}`}
        index={FILTERS.findIndex((f) => f.value === filter)}
        style={styles.switch}
      >
      <View style={styles.heading}>
        <Text maxFontSizeMultiplier={1.3} style={styles.listTitle} accessibilityRole="header">
          {active.title}
        </Text>
        {!isPending && !isError ? (
          <Text style={styles.count}>
            {list.length} {list.length === 1 ? 'place' : 'places'}
          </Text>
        ) : null}
      </View>

      {body}
      </SlideSwitch>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['2'] },
  switch: { gap: spacing['2'] },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing['1'],
  },
  listTitle: { ...typography.sectionTitle, fontSize: 24, lineHeight: 26, color: colors.text },
  count: { fontFamily: fontFamily.bodyMedium, fontSize: 13.5, color: colors.textSecondary },
  list: { backgroundColor: colors.surfaceDim, borderRadius: radius.list, overflow: 'hidden' },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  skeletonText: { flex: 1, gap: spacing['2'] },
});

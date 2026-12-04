/**
 * Home — /
 *   Header (Login / avatar left, logo right — from TabScreen)
 *   Welcome: "WELCOME TO", summit name + year (Lavender), "3 days · 12 events"
 *   Countdown card → Passes tab
 *   Quick links: Schedule, Speakers, Sponsors, Help
 *   Happening now: live event + up next
 *   Pull-to-refresh reloads the event list.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TabScreen } from '../../src/components';
import { summit } from '../../src/data/placeholder';
import { useEventsQuery } from '../../src/data/queries';
import { CountdownCard } from '../../src/features/home/CountdownCard';
import { HappeningNow } from '../../src/features/home/HappeningNow';
import { QuickLinks } from '../../src/features/home/QuickLinks';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { colors, fontFamily, fontSize, lineHeight, spacing } from '../../src/theme';

const year = summit.startDate.slice(0, 4);

export default function HomeScreen(): React.JSX.Element {
  const { data: events, refetch } = useEventsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  return (
    <TabScreen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.welcome}>
        <Text style={styles.kicker}>WELCOME TO</Text>
        <Text style={styles.name} accessibilityRole="header">
          {summit.name} <Text style={styles.year}>{year}</Text>
        </Text>
        <Text style={styles.subtitle}>
          {summit.days.length} days{events ? ` · ${events.length} events` : ''}
        </Text>
      </View>

      <CountdownCard />
      <QuickLinks />
      <HappeningNow />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['8'] },
  welcome: { gap: spacing['1'] },
  kicker: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  name: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['5xl'],
    lineHeight: fontSize['5xl'] * lineHeight.tight,
    color: colors.text,
  },
  year: { color: colors.accent },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
});

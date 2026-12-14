/**
 * Welcome — the Home stage (ui-redesign-v2-spec.md §5 Home). Runs from the very
 * top of the screen (behind the status bar) to a 32px rounded bottom edge.
 *   stage background, Spotlight + Jaali (7%, fading down) behind the content
 *   Header row (avatar + "Hi, <name>" / Log in, logo)
 *   "16–17 January 2027, MNIT Jaipur", "E-Summit ’27", "2 days, N events"
 *   Countdown bar until the summit starts: rolling d/h/m/s + tactile "Get pass"
 * The 1-second timer lives in CountdownBar only, so the rest of Home doesn't
 * re-render every second.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Jaali, RollingNumber, Spotlight, TactileButton } from '../../components';
import { summit } from '../../data/placeholder';
import { useEventsQuery } from '../../data/queries';
import { countdownTo } from '../../lib/schedule';
import { useNow } from '../../lib/useNow';
import { colors, fontFamily, glass, radius, screenPadding, spacing, typography } from '../../theme';
import { istInstant } from '../events/model';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "16–17 January 2027" (or "30 January – 1 February 2027" across months). */
export function summitDateRange(start: string, end: string): string {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy === ey && sm === em) {
    return `${sd === ed ? sd : `${sd}–${ed}`} ${MONTHS[sm - 1]} ${sy}`;
  }
  return `${sd} ${MONTHS[sm - 1]}${sy === ey ? '' : ` ${sy}`} – ${ed} ${MONTHS[em - 1]} ${ey}`;
}

/** Midnight India time on day 1, wherever the phone is. */
const start = istInstant(summit.startDate);

export function Welcome(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { data: events, isError } = useEventsQuery();

  return (
    <View style={[styles.stage, { paddingTop: insets.top }]}>
      <Spotlight />
      <Jaali opacity={0.07} fade />
      <Header />
      <View style={styles.text}>
        <Text style={styles.when}>
          {summitDateRange(summit.startDate, summit.endDate)}, {summit.venue}
        </Text>
        {/* The name already ends in ’27: never append the year again. */}
        <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
          {summit.name}
        </Text>
        {events && !isError ? (
          <Text style={styles.count}>
            {summit.days.length} days, {events.length} {events.length === 1 ? 'event' : 'events'}
          </Text>
        ) : null}
      </View>
      <CountdownBar />
    </View>
  );
}

const UNITS = [
  { key: 'days', unit: 'd', label: 'days' },
  { key: 'hours', unit: 'h', label: 'hours' },
  { key: 'mins', unit: 'm', label: 'minutes' },
  { key: 'secs', unit: 's', label: 'seconds' },
] as const;

/** Hidden once the summit has started. */
function CountdownBar(): React.JSX.Element | null {
  const c = countdownTo(start, useNow(1000));
  if (c.done) return null;

  return (
    <View style={styles.bar}>
      <View
        style={styles.left}
        accessible
        accessibilityLabel={`Starts in ${c.days} days, ${c.hours} hours, ${c.mins} minutes`}
      >
        <Text style={styles.startsIn}>Starts in</Text>
        <View style={styles.groups}>
          {UNITS.map((u) => (
            <View key={u.key} style={styles.group}>
              <RollingNumber
                value={c[u.key]}
                fontSize={typography.countdown.fontSize}
                lineHeight={typography.countdown.lineHeight}
                color={u.key === 'secs' ? colors.accentText : colors.text}
              />
              <Text style={styles.unit}>{u.unit}</Text>
            </View>
          ))}
        </View>
      </View>
      <TactileButton label="Get pass" onPress={() => router.push('/(tabs)/passes')} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: colors.stage,
    borderBottomLeftRadius: radius.stage,
    borderBottomRightRadius: radius.stage,
    overflow: 'hidden',
    paddingBottom: spacing['4'],
  },
  text: { paddingHorizontal: screenPadding, gap: spacing['1'], paddingBottom: spacing['2'] },
  when: { fontFamily: fontFamily.bodyMedium, fontSize: 14.5, color: colors.textSecondary },
  title: { ...typography.homeTitle, color: colors.text, paddingTop: 4 },
  count: { fontFamily: fontFamily.body, fontSize: 14, color: colors.textSecondary },

  bar: {
    marginTop: 18 - spacing['2'],
    marginHorizontal: screenPadding,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing['3'],
    backgroundColor: colors.inkVeil,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.border,
    borderRadius: radius.list,
    paddingVertical: 14,
    paddingHorizontal: spacing['4'],
  },
  left: { flexShrink: 1 },
  startsIn: { fontFamily: fontFamily.bodyMedium, fontSize: 12.5, color: colors.textSecondary, marginBottom: 2 },
  groups: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  group: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  unit: { fontFamily: fontFamily.bodyMedium, fontSize: 11, lineHeight: 14, color: colors.textSecondary, marginBottom: 2 },
});

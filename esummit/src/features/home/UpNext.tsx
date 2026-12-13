/**
 * Up next for you — at most 3 upcoming rows: events the user registered for,
 * plus speaker sessions (logic in ./pickUpNext.ts). One flat surface list.
 *   Row: 12-hour time (Big Shoulders) + AM/PM | name, tag + venue | chevron
 *   Live: the venue becomes a ping dot + "Live in <venue>" in mint.
 * Skeleton rows while events load; a retry row on error; hidden when empty.
 */

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ChevronRight, Mic } from 'lucide-react-native';
import { LivePing, PressableScale, SectionHeader, Skeleton } from '../../components';
import { useEventsQuery, useSpeakersQuery } from '../../data/queries';
import { useNow } from '../../lib/useNow';
import { selectIsLoggedIn, useAuthStore } from '../../store/authStore';
import { colors, fontFamily, iconStroke, minTouchTarget, radius, screenPadding, spacing, typography } from '../../theme';
import { pickUpNext, type UpNextRow } from './pickUpNext';

/** "15:00" → { time: "03:00", period: "PM" } */
function clock12(hhmm: string): { time: string; period: 'AM' | 'PM' } {
  const [h, m] = hhmm.split(':').map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return { time: `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`, period: h >= 12 ? 'PM' : 'AM' };
}

export function UpNext(): React.JSX.Element | null {
  const signedIn = useAuthStore(selectIsLoggedIn);
  const { data: events, isPending, isError, refetch } = useEventsQuery();
  const { data: speakers } = useSpeakersQuery();
  const now = useNow(30_000);
  const rows = useMemo(
    () => (events ? pickUpNext(events, speakers ?? [], now, signedIn) : []),
    [events, speakers, now, signedIn],
  );

  let list: React.ReactNode;
  if (isPending) {
    list = [0, 1, 2].map((i) => (
      <View key={i} style={[styles.row, i > 0 && styles.divider]} accessibilityLabel="Loading">
        <Skeleton width={46} height={30} />
        <View style={styles.middle}>
          <Skeleton width="70%" height={14} />
          <Skeleton width="45%" height={11} />
        </View>
      </View>
    ));
  } else if (isError) {
    list = (
      <View style={styles.row}>
        <Text style={[styles.name, styles.middle]}>Couldn&apos;t load the schedule</Text>
        <Pressable onPress={() => void refetch()} accessibilityRole="button" hitSlop={8} style={styles.retry}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  } else if (rows.length === 0) {
    return null;
  } else {
    list = rows.map((r, i) => <Row key={r.event.id} row={r} first={i === 0} />);
  }

  return (
    <View style={styles.wrap}>
      <SectionHeader
        title="Up next for you"
        actionLabel="Schedule"
        onActionPress={() => router.push('/(tabs)/events')}
        note={
          signedIn
            ? 'Events you registered for, plus speaker sessions'
            : 'Speaker sessions. Log in to see the events you registered for.'
        }
      />
      <View style={styles.list}>{list}</View>
    </View>
  );
}

function Row({ row, first }: { row: UpNextRow; first: boolean }) {
  const { event, kind, live } = row;
  const { time, period } = clock12(event.startTime ?? '00:00');
  const tag = kind === 'registered' ? { Icon: Check, label: 'Registered' } : { Icon: Mic, label: 'Speaker session' };

  return (
    <PressableScale
      onPress={() => router.push(`/event/${encodeURIComponent(event.slug)}`)}
      accessibilityRole="button"
      accessibilityLabel={`${time} ${period}, ${event.name}. ${tag.label}. ${live ? `Live in ${event.venue}` : event.venue}`}
      style={[styles.row, !first && styles.divider]}
    >
      <View style={styles.timeCol}>
        <Text style={styles.time}>{time}</Text>
        <Text style={styles.period}>{period}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.name} numberOfLines={1}>
          {event.name}
        </Text>
        <View style={styles.meta}>
          <View style={styles.tag}>
            <tag.Icon size={14} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.tagText}>{tag.label}</Text>
          </View>
          {live ? (
            <View style={styles.tag}>
              <LivePing />
              <Text style={styles.live} numberOfLines={1}>
                Live in {event.venue}
              </Text>
            </View>
          ) : (
            <Text style={styles.venue} numberOfLines={1}>
              {event.venue}
            </Text>
          )}
        </View>
      </View>
      <ChevronRight size={18} color={colors.chevron} strokeWidth={iconStroke} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: screenPadding },
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    paddingVertical: 14,
    paddingHorizontal: spacing['4'],
  },
  /** 1px line, inset from the left. */
  divider: { borderTopWidth: 1, borderTopColor: colors.divider, marginLeft: spacing['4'], paddingLeft: 0 },
  timeCol: { width: 58 },
  time: { ...typography.scheduleTime, color: colors.text },
  period: { fontFamily: fontFamily.bodyMedium, fontSize: 11, lineHeight: 14, color: colors.textSecondary, marginTop: 2 },
  middle: { flex: 1, gap: 4 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 15.5, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], flexWrap: 'nowrap' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  tagText: { fontFamily: fontFamily.bodySemiBold, fontSize: 12.5, color: colors.accent },
  venue: { flexShrink: 1, fontFamily: fontFamily.body, fontSize: 12.5, color: colors.textTertiary },
  live: { flexShrink: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 12.5, color: colors.success },
  retry: { minHeight: minTouchTarget, justifyContent: 'center' },
  retryText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
});

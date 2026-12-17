/**
 * Welcome — the Home stage (ui-redesign-v2-spec.md §5 Home). Runs from the very
 * top of the screen (behind the status bar) to a 32px rounded bottom edge.
 *   stage background, Spotlight + Jaali (7%, fading down) behind the content
 *   Header row (avatar + "Hi, <name>" / Log in, logo)
 *   "15–17 January 2027, MNIT Jaipur", "E-Summit ’27", "3 days, N events"
 *   Countdown bar until the summit starts: rolling d/h/m/s + tactile "Get pass"
 * The 1-second timer lives in CountdownBar only, so the rest of Home doesn't
 * re-render every second.
 */

import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Jaali, RollingNumber, SoftButton, Spotlight, TactileButton, PressableScale } from '../../components';
import { summit } from '../../data/placeholder';
import { useEventsQuery, useMyPassesQuery } from '../../data/queries';
import { countdownTo } from '../../lib/schedule';
import { useNow } from '../../lib/useNow';
import { EntryQrSheet } from '../entryQr/EntryQrViews';
import { selectIsLoggedIn, useAuthStore } from '../../store/authStore';
import { colors, fontFamily, glass, radius, screenPadding, spacing, typography } from '../../theme';
import { countdownNow, stageForMode, summitStart, type StageMode } from './eventLifecycle';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "15–17 January 2027" (or "30 January – 1 February 2027" across months). */
export function summitDateRange(start: string, end: string): string {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy === ey && sm === em) {
    return `${sd === ed ? sd : `${sd}–${ed}`} ${MONTHS[sm - 1]} ${sy}`;
  }
  return `${sd} ${MONTHS[sm - 1]}${sy === ey ? '' : ` ${sy}`} – ${ed} ${MONTHS[em - 1]} ${ey}`;
}

export function Welcome(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { data: events, isError } = useEventsQuery();
  const [preview, setPreview] = useState<{ mode: StageMode; selectedAt: Date }>({ mode: 'auto', selectedAt: new Date() });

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
      <EventStatus preview={preview} />
      {__DEV__ ? <StagePreview mode={preview.mode} onSelect={(mode) => setPreview({ mode, selectedAt: new Date() })} /> : null}
    </View>
  );
}

const UNITS = [
  { key: 'days', unit: 'd', label: 'days' },
  { key: 'hours', unit: 'h', label: 'hours' },
  { key: 'mins', unit: 'm', label: 'minutes' },
  { key: 'secs', unit: 's', label: 'seconds' },
] as const;

function EventStatus({ preview }: { preview: { mode: StageMode; selectedAt: Date } }): React.JSX.Element {
  const now = useNow(1000);
  const signedIn = useAuthStore(selectIsLoggedIn);
  const hasPass = useMyPassesQuery().data?.hasActivePass === true;
  const [qrOpen, setQrOpen] = useState(false);
  const stage = stageForMode(now, preview.mode);
  const c = countdownTo(summitStart, countdownNow(now, preview.mode, preview.selectedAt));

  if (stage === 'during') {
    return (
      <>
        <View style={[styles.bar, styles.liveBar]}>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveLabel}>LIVE NOW</Text>
          </View>
          <View style={styles.liveActions}>
            <SoftButton label="Live Schedule" onPress={() => router.push('/(tabs)/events')} style={styles.liveButton} />
            <TactileButton
              label="Your QR"
              onPress={() => signedIn ? setQrOpen(true) : router.push('/(auth)/login')}
              style={styles.liveButton}
            />
          </View>
        </View>
        <EntryQrSheet visible={qrOpen} onClose={() => setQrOpen(false)} />
      </>
    );
  }

  if (stage === 'after') {
    return (
      <View style={styles.bar}>
        <View style={styles.statusCopy}>
          <Text style={styles.statusTitle}>Thank you for being part of E-Summit ’27!</Text>
          <Text style={styles.statusDetail}>Explore more moments from E-Cell, MNIT Jaipur.</Text>
        </View>
        <SoftButton label="Highlights" onPress={() => void Linking.openURL('https://ecellmnit.org.in/gallery').catch(() => undefined)} />
      </View>
    );
  }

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
      <TactileButton label={hasPass ? 'My pass' : 'Get pass'} onPress={() => router.push('/(tabs)/passes')} />
    </View>
  );
}

const PREVIEW_MODES: { mode: StageMode; label: string }[] = [
  { mode: 'auto', label: 'AUTO / REAL DATE' },
  { mode: 'before', label: 'BEFORE EVENT' },
  { mode: 'during', label: 'DURING EVENT' },
  { mode: 'after', label: 'AFTER EVENT' },
];

function StagePreview({ mode, onSelect }: { mode: StageMode; onSelect: (mode: StageMode) => void }) {
  return <View style={styles.preview}>
    <Text style={styles.previewTitle}>DEV ONLY · EVENT STAGE</Text>
    <View style={styles.previewOptions}>
      {PREVIEW_MODES.map((option) => <PressableScale
        key={option.mode}
        onPress={() => onSelect(option.mode)}
        accessibilityRole="button"
        accessibilityState={{ selected: mode === option.mode }}
        style={[styles.previewOption, mode === option.mode && styles.previewSelected]}
      >
        <Text style={styles.previewText}>{option.label}</Text>
      </PressableScale>)}
    </View>
  </View>;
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
    flexWrap: 'wrap', // small phones: "Get pass" moves under the countdown instead of overlapping it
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
  statusCopy: { flex: 1, minWidth: 180, gap: 4 },
  liveBar: { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 14, gap: spacing['3'] },
  liveIndicator: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accentText },
  liveLabel: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.accentText },
  liveActions: { flexDirection: 'row', gap: spacing['2'] },
  liveButton: { flex: 1, paddingHorizontal: 12 },
  statusTitle: { fontFamily: fontFamily.displayBold, fontSize: 25, lineHeight: 29, color: colors.text },
  statusDetail: { fontFamily: fontFamily.body, fontSize: 13, color: colors.textSecondary },
  preview: { marginHorizontal: screenPadding, marginTop: spacing['3'], gap: spacing['2'] },
  previewTitle: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.textTertiary },
  previewOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  previewOption: { paddingHorizontal: 10, paddingVertical: 9, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.divider },
  previewSelected: { backgroundColor: colors.surfaceRaised, borderColor: colors.accentText },
  previewText: { fontFamily: fontFamily.bodyMedium, fontSize: 10, color: colors.text },
});

/**
 * Speakers — /speakers
 *   Back button, logo, "Speakers" title
 *   Segmented tabs: This year | Past speakers
 *
 *   THIS YEAR
 *     Filter chips: All, Founders, Investors, Industry (selected = white chip)
 *     Keynote card (primary fill, Indigo Ink circle): first keynote in the filter
 *     2-column grid of the rest: round photo (Lavender border), name, role, session time
 *     Tap → that session's Event Detail
 *
 *   PAST SPEAKERS
 *     Intro line, year chips (All years + years present in pastSpeakers, newest first)
 *     List cards: square photo, name, role, "Talk: <title>", Lavender year badge
 */

import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Badge, Chip, IconButton, LogoBox, SegmentedTabs, type SegmentOption } from '../src/components';
import { getEvent, pastSpeakers, speakers } from '../src/data/placeholder';
import type { PastSpeaker, Speaker, SpeakerCategory } from '../src/data/types';
import { initials } from '../src/lib/format';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../src/theme';

type Tab = 'current' | 'past';
type CategoryFilter = 'All' | SpeakerCategory;

const TAB_OPTIONS: SegmentOption<Tab>[] = [
  { value: 'current', label: 'This year' },
  { value: 'past', label: 'Past speakers' },
];

const CATEGORY_FILTERS: CategoryFilter[] = ['All', 'Founders', 'Investors', 'Industry'];

const PAST_YEARS = Array.from(new Set(pastSpeakers.map((s) => s.year))).sort((a, b) => b - a);

const GUTTER = spacing['3'];

/** "Day 1 · 11:00" — falls back to the bare time if the event is missing. */
function sessionLabel(s: Speaker): string {
  const event = getEvent(s.sessionEventId);
  return event ? `Day ${event.day} · ${s.sessionTime}` : s.sessionTime;
}

const openSession = (s: Speaker) => router.push(`/event/${s.sessionEventId}`);

export default function SpeakersScreen(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('current');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <LogoBox />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">
          Speakers
        </Text>
        <SegmentedTabs options={TAB_OPTIONS} value={tab} onChange={setTab} />
        {tab === 'current' ? <ThisYear /> : <Past />}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── This year ────────────────────────────────────────────────────────────────

function ThisYear() {
  const [filter, setFilter] = useState<CategoryFilter>('All');

  const { keynote, rest } = useMemo(() => {
    const list = filter === 'All' ? speakers : speakers.filter((s) => s.category === filter);
    const featured = list.find((s) => s.isKeynote) ?? null;
    return { keynote: featured, rest: list.filter((s) => s !== featured) };
  }, [filter]);

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {CATEGORY_FILTERS.map((c) => (
          <Chip key={c} label={c} tone="white" selected={filter === c} onPress={() => setFilter(c)} />
        ))}
      </ScrollView>

      {keynote ? <KeynoteCard speaker={keynote} /> : null}

      {rest.length > 0 ? (
        <View style={styles.grid}>
          {rest.map((s) => (
            <View key={s.id} style={styles.cell}>
              <SpeakerCard speaker={s} />
            </View>
          ))}
        </View>
      ) : null}

      {!keynote && rest.length === 0 ? <Text style={styles.empty}>No speakers in this category yet.</Text> : null}
    </>
  );
}

function KeynoteCard({ speaker }: { speaker: Speaker }) {
  const time = sessionLabel(speaker);
  return (
    <Pressable
      onPress={() => openSession(speaker)}
      accessibilityRole="button"
      accessibilityLabel={`Keynote: ${speaker.name}, ${speaker.role}, ${time}. Open session`}
      style={({ pressed }) => [styles.keynote, pressed && styles.pressed]}
    >
      <View style={styles.keynoteCircle} />
      <Avatar name={speaker.name} photo={speaker.photo} size={72} style={styles.keynoteAvatar} />
      <View style={styles.keynoteText}>
        <Text style={styles.keynoteLabel}>KEYNOTE</Text>
        <Text style={styles.keynoteName} numberOfLines={2}>
          {speaker.name}
        </Text>
        <Text style={styles.keynoteMeta} numberOfLines={2}>
          {speaker.role} · {time}
        </Text>
      </View>
    </Pressable>
  );
}

function SpeakerCard({ speaker }: { speaker: Speaker }) {
  const time = sessionLabel(speaker);
  return (
    <Pressable
      onPress={() => openSession(speaker)}
      accessibilityRole="button"
      accessibilityLabel={`${speaker.name}, ${speaker.role}, ${time}. Open session`}
      style={({ pressed }) => [styles.speakerCard, pressed && styles.pressed]}
    >
      <Avatar name={speaker.name} photo={speaker.photo} size={72} style={styles.ringed} />
      <Text style={styles.speakerName} numberOfLines={2}>
        {speaker.name}
      </Text>
      <Text style={styles.speakerRole} numberOfLines={2}>
        {speaker.role}
      </Text>
      <Text style={styles.speakerTime}>{time}</Text>
    </Pressable>
  );
}

// ─── Past speakers ────────────────────────────────────────────────────────────

function Past() {
  const [year, setYear] = useState<number | 'all'>('all');
  const list = useMemo(
    () =>
      (year === 'all' ? pastSpeakers : pastSpeakers.filter((s) => s.year === year))
        .slice()
        .sort((a, b) => b.year - a.year),
    [year],
  );

  return (
    <>
      <Text style={styles.intro}>
        Founders, investors and leaders who have taken the E-Summit stage before.
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All years" tone="white" selected={year === 'all'} onPress={() => setYear('all')} />
        {PAST_YEARS.map((y) => (
          <Chip key={y} label={String(y)} tone="white" selected={year === y} onPress={() => setYear(y)} />
        ))}
      </ScrollView>

      {list.length > 0 ? (
        list.map((s) => <PastCard key={s.id} speaker={s} />)
      ) : (
        <Text style={styles.empty}>No past speakers for this year.</Text>
      )}
    </>
  );
}

function PastCard({ speaker }: { speaker: PastSpeaker }) {
  return (
    <View
      style={styles.pastCard}
      accessible
      accessibilityLabel={`${speaker.name}, ${speaker.role}. Talk: ${speaker.talkTitle}. ${speaker.year}`}
    >
      <View style={styles.pastPhoto}>
        {speaker.photo ? (
          <Image source={{ uri: speaker.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <Text style={styles.pastInitials}>{initials(speaker.name)}</Text>
        )}
      </View>
      <View style={styles.pastText}>
        <Text style={styles.speakerName} numberOfLines={1}>
          {speaker.name}
        </Text>
        <Text style={styles.speakerRole} numberOfLines={1}>
          {speaker.role}
        </Text>
        <Text style={styles.pastTalk} numberOfLines={2}>
          Talk: {speaker.talkTitle}
        </Text>
      </View>
      <Badge label={String(speaker.year)} style={styles.yearBadge} />
    </View>
  );
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function Avatar({
  name,
  photo,
  size,
  style,
}: {
  name: string;
  photo: string | null;
  size: number;
  style?: StyleProp<ViewStyle>;
}) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.avatar, shape, style]}>
      {photo ? (
        <Image source={{ uri: photo }} style={[StyleSheet.absoluteFill, shape]} resizeMode="cover" />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.3 }]}>{initials(name)}</Text>
      )}
    </View>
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
  chips: { gap: spacing['2'], paddingVertical: 3 },
  pressed: { opacity: 0.8 },
  empty: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing['6'],
  },

  // Keynote
  keynote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['4'],
    backgroundColor: colors.primary,
    borderRadius: radius.cardLg,
    padding: spacing['5'],
    overflow: 'hidden',
  },
  keynoteCircle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.secondary,
    top: -60,
    right: -50,
  },
  keynoteAvatar: { borderWidth: 2, borderColor: colors.accent },
  keynoteText: { flex: 1, gap: 2 },
  keynoteLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: fontSize.xxs,
    letterSpacing: 1.5,
    color: colors.accent,
  },
  keynoteName: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.onPrimary },
  keynoteMeta: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.passMuted },

  // Grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cell: { width: '50%', padding: GUTTER / 2 },
  speakerCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
    gap: 2,
    flex: 1,
  },
  ringed: { borderWidth: 2, borderColor: colors.accent, marginBottom: spacing['2'] },
  speakerName: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: fontSize.md,
    color: colors.text,
    textAlign: 'center',
  },
  speakerRole: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  speakerTime: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    color: colors.accent,
    marginTop: spacing['1'],
  },

  // Past
  intro: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  pastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['3'],
  },
  pastPhoto: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pastInitials: { fontFamily: fontFamily.heading, fontSize: fontSize.lg, color: colors.accent },
  pastText: { flex: 1, gap: 2 },
  pastTalk: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xs, color: colors.text, marginTop: 2 },
  yearBadge: { alignSelf: 'center' },

  // Avatar
  avatar: {
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: { fontFamily: fontFamily.heading, color: colors.onAccent },
});

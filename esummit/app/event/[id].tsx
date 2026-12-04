/**
 * Event detail — /event/[id]
 *   Banner (250px + status bar): image or primary fill with an Indigo Ink circle;
 *     back / share / bookmark buttons, "Category · Day X" badge, title.
 *   2×2 info grid: Date, Time, Venue ("Open in map →" → Map focused on the venue), Prize pool (Lavender).
 *   About, Rules, Coordinator card (call → tel:).
 *   Sticky bottom bar: seats left + Register now ⇄ Registered ✓.
 * Registration is kept on-device (registrationStore) for now (frontend-only phase).
 */

import React, { useEffect } from 'react';
import { Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bookmark, Phone, Share2, type LucideIcon } from 'lucide-react-native';
import { Button } from '../../src/components';
import { getEvent } from '../../src/data/placeholder';
import { formatShortDate, initials } from '../../src/lib/format';
import { selectIsBookmarked, useBookmarkStore } from '../../src/store/bookmarkStore';
import { selectIsRegistered, useRegistrationStore } from '../../src/store/registrationStore';
import {
  cardScrim,
  colors,
  fontFamily,
  fontSize,
  lineHeight,
  minTouchTarget,
  radius,
  screenPadding,
  spacing,
} from '../../src/theme';

const BANNER_HEIGHT = 250;

export default function EventDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = getEvent(id ?? '');
  const insets = useSafeAreaInsets();

  const bookmarked = useBookmarkStore(selectIsBookmarked(id ?? ''));
  const toggleBookmark = useBookmarkStore((s) => s.toggle);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const registered = useRegistrationStore(selectIsRegistered(id ?? ''));
  const toggleRegistration = useRegistrationStore((s) => s.toggle);
  const hydrateRegistrations = useRegistrationStore((s) => s.hydrate);

  useEffect(() => {
    hydrateBookmarks();
    hydrateRegistrations();
  }, [hydrateBookmarks, hydrateRegistrations]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/events'));

  if (!event) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missing}>
          <Text style={styles.sectionTitle}>Event not found</Text>
          <Button label="Back to events" onPress={goBack} />
        </View>
      </SafeAreaView>
    );
  }

  const share = () => {
    Share.share({
      title: event.name,
      message: `${event.name} — ${formatShortDate(event.date)}, ${event.startTime} at ${event.venue}`,
    }).catch(() => undefined);
  };

  const call = () => {
    Linking.openURL(`tel:${event.coordinator.phone.replace(/[^\d+]/g, '')}`).catch(() => undefined);
  };

  const openMap = () => router.push({ pathname: '/(tabs)/map', params: { venue: event.venueId } });

  // Registration (local only): taking a seat reduces seats left by one.
  const seatsLeft = event.seatsLeft === null ? null : Math.max(0, event.seatsLeft - (registered ? 1 : 0));
  const soldOut = seatsLeft === 0 && !registered;
  const regOpen = event.registrationStatus === 'OPEN';
  const ctaLabel = registered
    ? 'Registered ✓'
    : !regOpen
      ? event.registrationStatus === 'CLOSED'
        ? 'Registration closed'
        : 'Opens soon'
      : soldOut
        ? 'Sold out'
        : 'Register now';

  const bottomBarHeight = 76 + insets.bottom;

  return (
    <View style={styles.safe}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomBarHeight + spacing['6'] }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Banner ─────────────────────────────────────────── */}
        <View style={[styles.banner, { height: BANNER_HEIGHT + insets.top }]}>
          {event.image ? (
            <Image source={{ uri: event.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <View style={styles.bannerFallback}>
              <View style={styles.bannerCircle} />
            </View>
          )}
          <LinearGradient
            colors={cardScrim.colors}
            locations={cardScrim.locations}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <View style={[styles.bannerBar, { paddingTop: insets.top + spacing['2'] }]}>
            <GlassButton icon={ArrowLeft} onPress={goBack} label="Go back" />
            <View style={styles.bannerActions}>
              <GlassButton icon={Share2} onPress={share} label="Share event" />
              <GlassButton
                icon={Bookmark}
                onPress={() => toggleBookmark(event.id)}
                label={bookmarked ? 'Remove bookmark' : 'Bookmark event'}
                active={bookmarked}
              />
            </View>
          </View>

          <View style={styles.bannerText}>
            <View style={styles.darkBadge}>
              <Text style={styles.darkBadgeText}>
                {event.category} · Day {event.day}
              </Text>
            </View>
            <Text style={styles.title} accessibilityRole="header" numberOfLines={3}>
              {event.name}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* ── Info grid ────────────────────────────────────── */}
          <View style={styles.grid}>
            <InfoCell label="Date" value={formatShortDate(event.date)} />
            <InfoCell label="Time" value={`${event.startTime} – ${event.endTime}`} />
            <InfoCell label="Venue" value={event.venue}>
              <Pressable
                onPress={openMap}
                accessibilityRole="link"
                accessibilityLabel={`Open ${event.venue} in map`}
                hitSlop={8}
              >
                <Text style={styles.mapLink}>Open in map →</Text>
              </Pressable>
            </InfoCell>
            <InfoCell label="Prize pool" value={event.prizePool ?? '—'} highlight={!!event.prizePool} />
          </View>

          {/* ── About ────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.body}>{event.description}</Text>
          </View>

          {/* ── Rules ────────────────────────────────────────── */}
          {event.rules.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Rules</Text>
              {event.rules.map((rule, i) => (
                <View key={i} style={styles.rule}>
                  <View style={styles.bullet} />
                  <Text style={[styles.body, styles.ruleText]}>{rule}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* ── Coordinator ──────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Coordinator</Text>
            <View style={styles.coordinator}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(event.coordinator.name) || '?'}</Text>
              </View>
              <View style={styles.coordinatorText}>
                <Text style={styles.coordinatorName} numberOfLines={1}>
                  {event.coordinator.name}
                </Text>
                <Text style={styles.coordinatorPhone}>{event.coordinator.phone}</Text>
              </View>
              <Pressable
                onPress={call}
                accessibilityRole="button"
                accessibilityLabel={`Call ${event.coordinator.name}`}
                style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}
              >
                <Phone size={18} color={colors.onPrimary} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── Sticky bottom bar ─────────────────────────────── */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + spacing['3'] }]}>
        <View style={styles.seats}>
          <Text style={styles.seatsLabel}>Seats left</Text>
          {seatsLeft === null || event.seatsTotal === null ? (
            <Text style={styles.seatsValue}>Open entry</Text>
          ) : (
            <Text style={styles.seatsValue}>
              {seatsLeft}
              <Text style={styles.seatsTotal}> / {event.seatsTotal}</Text>
            </Text>
          )}
        </View>
        <Button
          label={ctaLabel}
          variant={registered ? 'outline' : 'primary'}
          disabled={!registered && (!regOpen || soldOut)}
          onPress={() => toggleRegistration(event.id)}
          accessibilityLabel={registered ? 'Registered. Tap to cancel registration' : ctaLabel}
          style={styles.cta}
        />
      </View>
    </View>
  );
}

function GlassButton({
  icon: Icon,
  onPress,
  label,
  active = false,
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.glass, pressed && styles.pressed]}
    >
      <Icon
        size={20}
        color={active ? colors.accent : colors.text}
        fill={active ? colors.accent : colors.transparent}
        strokeWidth={2}
      />
    </Pressable>
  );
}

function InfoCell({
  label,
  value,
  highlight = false,
  children,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.cellWrap}>
      <View style={[styles.cell, highlight && styles.cellHighlight]}>
        <Text style={[styles.cellLabel, highlight && styles.onAccent]}>{label}</Text>
        <Text style={[styles.cellValue, highlight && styles.onAccent]} numberOfLines={2}>
          {value}
        </Text>
        {children}
      </View>
    </View>
  );
}

const GUTTER = spacing['3'];

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] },
  pressed: { opacity: 0.7 },

  // Banner
  banner: { justifyContent: 'space-between', overflow: 'hidden' },
  bannerFallback: { ...StyleSheet.absoluteFill, backgroundColor: colors.primary, overflow: 'hidden' },
  bannerCircle: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    right: -70,
    top: -40,
    backgroundColor: colors.secondary,
  },
  bannerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
  },
  bannerActions: { flexDirection: 'row', gap: spacing['2'] },
  glass: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    backgroundColor: colors.glassDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: { paddingHorizontal: screenPadding, paddingBottom: spacing['5'], gap: spacing['2'] },
  darkBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.glassDark,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: spacing['1'],
  },
  darkBadgeText: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.xs, color: colors.text },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['3xl'],
    lineHeight: fontSize['3xl'] * lineHeight.tight,
    color: colors.text,
  },

  content: { paddingHorizontal: screenPadding, paddingTop: spacing['5'], gap: spacing['6'] },

  // Info grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GUTTER / 2 },
  cellWrap: { width: '50%', padding: GUTTER / 2 },
  cell: {
    flex: 1,
    minHeight: 92,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
    gap: spacing['1'],
  },
  cellHighlight: { backgroundColor: colors.accent, borderColor: colors.accent },
  cellLabel: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xs, color: colors.textMuted },
  cellValue: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.md, color: colors.text },
  onAccent: { color: colors.onAccent },
  mapLink: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.xs, color: colors.accent, marginTop: 2 },

  // Sections
  section: { gap: spacing['3'] },
  sectionTitle: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * lineHeight.normal,
    color: colors.textMuted,
  },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing['3'] },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginTop: (fontSize.base * lineHeight.normal - 6) / 2,
  },
  ruleText: { flex: 1 },

  // Coordinator
  coordinator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
  avatar: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.heading, fontSize: fontSize.base, color: colors.onAccent },
  coordinatorText: { flex: 1 },
  coordinatorName: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text },
  coordinatorPhone: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  callButton: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['4'],
    paddingHorizontal: screenPadding,
    paddingTop: spacing['3'],
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  seats: { flexShrink: 0 },
  seatsLabel: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },
  seatsValue: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  seatsTotal: { fontFamily: fontFamily.headingMedium, fontSize: fontSize.base, color: colors.textMuted },
  cta: { flex: 1 },
});

/**
 * Profile — /profile (ui-redesign-v2-spec.md §5 "Profile")
 *   Title bar: "Profile" left, logo right (replaces the usual Header)
 *   Attendee badge: gradient band with a lanyard slot + role, lavender squircle avatar,
 *     "Show my pass" → Passes, name, institute, primary pass chip,
 *     inline stats "N registered | N saved" (each opens that my-events list)
 *   List 1: Edit profile, My registered events, Saved events, + Scan passes (admins)
 *   List 2: Notifications, Emergency contacts, Log out (clears the auth store → Login)
 *
 * Guests see a card asking them to log in instead.
 */

import React, { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  Bookmark,
  CalendarCheck,
  ChevronRight,
  Siren,
  LogOut,
  QrCode,
  ScanLine,
  User,
  UserPen,
  type LucideIcon,
} from 'lucide-react-native';
import { Jaali, PressableScale, TabScreen, TactileButton, TitleBar } from '../../src/components';
import { useEventsQuery, useMyPassesQuery } from '../../src/data/queries';
import { initials } from '../../src/lib/format';
import type { Role } from '../../src/lib/schemas';
import { selectHasScanner, selectUser, useAuthStore } from '../../src/store/authStore';
import { useBookmarkStore } from '../../src/store/bookmarkStore';
import {
  colors,
  fontFamily,
  iconStroke,
  minTouchTarget,
  palette,
  radius,
  spacing,
  ticket,
  typography,
} from '../../src/theme';

const comingSoon = (what: string) => () => Alert.alert(what, 'Coming soon.');

const ROLE_LABEL: Record<Role, string> = { STUDENT: 'Attendee', EDITOR: 'Editor', ADMIN: 'Admin' };

const BAND = 84;
const AVATAR = 76;
const RING = 4;

export default function ProfileScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);

  return (
    <TabScreen header={<TitleBar title="Profile" />} contentStyle={styles.content}>
      {user ? <SignedIn /> : <Guest />}
    </TabScreen>
  );
}

interface MenuItem {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  value?: string;
  danger?: boolean;
}

function SignedIn() {
  const user = useAuthStore(selectUser);
  const hasScanner = useAuthStore(selectHasScanner);
  const logout = useAuthStore((s) => s.logout);

  const { data: myPasses } = useMyPassesQuery();
  const activePass = myPasses?.passes.find((p) => p.status === 'ACTIVE' && p.type.kind === 'MAIN') ?? null;
  const pass = activePass ? { tierName: activePass.type.name } : null;
  const savedCount = useBookmarkStore((s) => s.ids.length);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const { data: events } = useEventsQuery();
  const registeredCount = (events ?? []).filter((e) => e.isRegistered).length;

  useEffect(() => {
    void hydrateBookmarks();
  }, [hydrateBookmarks]);

  if (!user) return null;

  const subline = user.instituteName || user.email;
  const openRegistered = () => router.push({ pathname: '/my-events', params: { list: 'registered' } });
  const openSaved = () => router.push({ pathname: '/my-events', params: { list: 'saved' } });

  const onLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const mine: MenuItem[] = [
    {
      icon: UserPen,
      label: user.onboardingCompleted ? 'Edit profile' : 'Complete your profile',
      onPress: () => router.push('/complete-profile'),
    },
    { icon: CalendarCheck, label: 'My registered events', onPress: openRegistered },
    { icon: Bookmark, label: 'Saved events', onPress: openSaved },
  ];
  if (hasScanner) {
    mine.push({ icon: ScanLine, label: 'Scan passes', onPress: () => router.push('/scanner') });
  }
  const more: MenuItem[] = [
    { icon: Bell, label: 'Notifications', onPress: comingSoon('Notifications') },
    { icon: Siren, label: 'Emergency contacts', onPress: () => router.push('/help') },
    { icon: LogOut, label: 'Log out', onPress: () => void onLogout(), danger: true },
  ];

  return (
    <>
      <View style={styles.badge}>
        <LinearGradient
          colors={[palette.violet, palette.indigo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.band}
        >
          <Jaali opacity={0.1} />
          <View style={styles.slot} />
          <Text style={styles.role}>{ROLE_LABEL[user.role]}</Text>
        </LinearGradient>

        <View style={styles.avatarRow}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text maxFontSizeMultiplier={1.3} style={styles.avatarText}>{initials(user.name) || '?'}</Text>
            </View>
          </View>
          <TactileButton
            label="Show my pass"
            onPress={() => router.push('/(tabs)/passes')}
            leftIcon={<QrCode size={18} color={colors.text} strokeWidth={iconStroke} />}
            accessibilityLabel={pass ? 'Show my pass QR code' : 'Get a pass'}
            style={styles.passButton}
          />
        </View>

        <View style={styles.identity}>
          <Text maxFontSizeMultiplier={1.3} style={styles.name} numberOfLines={2}>
            {user.name}
          </Text>
          <Text style={styles.institute} numberOfLines={1}>
            {subline}
          </Text>
          {pass ? (
            <View style={styles.passChip}>
              <Text style={styles.passChipText} numberOfLines={1}>
                {pass.tierName}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.stats}>
          <Stat value={registeredCount} label="registered" onPress={openRegistered} />
          <View style={styles.statDivider} />
          <Stat value={savedCount} label="saved" onPress={openSaved} />
        </View>
      </View>

      <MenuList items={mine} />
      <MenuList items={more} />
    </>
  );
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. Show the list`}
      style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
    >
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

/** Row padding + icon + gap: dividers start under the label. */
const INSET = 16 + 20 + 14;

function MenuList({ items }: { items: MenuItem[] }) {
  return (
    <View style={styles.list}>
      {items.map(({ icon: Icon, label, onPress, value, danger }, i) => (
        <PressableScale
          key={label}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={value ? `${label}, ${value}` : label}
          style={styles.row}
        >
          {i < items.length - 1 ? <View pointerEvents="none" style={styles.divider} /> : null}
          <Icon size={20} color={danger ? colors.danger : colors.accent} strokeWidth={iconStroke} />
          <Text style={[styles.rowLabel, danger && styles.danger]}>{label}</Text>
          {value ? <Text style={styles.rowValue}>{value}</Text> : null}
          {danger ? null : <ChevronRight size={18} color={colors.chevron} strokeWidth={iconStroke} />}
        </PressableScale>
      ))}
    </View>
  );
}

function Guest() {
  return (
    <View style={styles.guestCard}>
      <User size={36} color={colors.accent} strokeWidth={iconStroke} />
      <Text maxFontSizeMultiplier={1.3} style={styles.guestTitle}>You're not logged in</Text>
      <Text style={styles.institute}>Log in to register for events and see your pass.</Text>
      <TactileButton label="Log in" size="lg" fullWidth onPress={() => router.push('/(auth)/login')} style={styles.guestCta} />
      <Pressable
        onPress={() => router.push({ pathname: '/(auth)/login', params: { mode: 'signup' } })}
        accessibilityRole="link"
        style={styles.textLink}
      >
        <Text style={styles.textLinkLabel}>Create an account</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },

  // Badge
  badge: { backgroundColor: colors.surface, borderRadius: radius.cardLg, overflow: 'hidden' },
  band: { height: BAND, alignItems: 'center', overflow: 'hidden' },
  slot: {
    marginTop: 12,
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    opacity: 0.7,
  },
  role: {
    position: 'absolute',
    right: 16,
    bottom: 10,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 12,
    color: ticket.summit,
  },
  // The avatar sits half on the band; the button lines up with the band's bottom edge.
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20 - RING,
    paddingRight: 16,
    marginTop: -(AVATAR / 2 + RING),
    zIndex: 1,
  },
  /** 48px button centred on the band's bottom edge. */
  passButton: { marginTop: AVATAR / 2 + RING - 24 },
  avatarRing: { padding: RING, borderRadius: 24 + RING, backgroundColor: colors.surface },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.display, fontSize: 30, color: colors.onAccent },
  identity: { paddingHorizontal: 20, paddingTop: spacing['3'], gap: 2 },
  name: { ...typography.screenTitle, fontSize: 30, lineHeight: 30, color: colors.text },
  institute: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  passChip: {
    alignSelf: 'flex-start',
    marginTop: spacing['2'],
    borderRadius: radius.chip,
    backgroundColor: colors.surfaceRaised,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  passChipText: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.accent },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing['4'],
    marginHorizontal: 20,
    paddingVertical: spacing['2'],
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6, minHeight: minTouchTarget, paddingTop: 10 },
  statDivider: { width: 1, height: 24, backgroundColor: colors.divider, marginRight: 16 },
  statValue: { fontFamily: fontFamily.displayBold, fontSize: 22, color: colors.text },
  statLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  pressed: { opacity: 0.7 },

  // Lists
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16 },
  divider: { position: 'absolute', left: INSET, right: 0, bottom: 0, height: 1, backgroundColor: colors.divider },
  rowLabel: { flex: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  rowValue: { fontFamily: fontFamily.body, fontSize: 14, color: colors.textSecondary },
  danger: { color: colors.danger },

  // Guest
  guestCard: { backgroundColor: colors.surface, borderRadius: radius.cardLg, padding: 20, gap: spacing['2'] },
  guestTitle: { ...typography.sectionTitle, color: colors.text, marginTop: spacing['2'] },
  guestCta: { marginTop: spacing['3'] },
  textLink: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  textLinkLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
});

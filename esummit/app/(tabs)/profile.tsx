/**
 * Profile — /profile (ui-redesign-v2-spec.md §5 "Profile")
 *   Title bar: "Profile" left, logo right (replaces the usual Header)
 *   Attendee badge = the pass card (mobile-app-guide.md §7, app-update-1.20 §10.1): gradient band
 *     with a lanyard slot + role, lavender squircle avatar, "Show my pass" → Passes, name,
 *     institute, then "I am a" / dates / pass ("Not bought yet" without one), with the small
 *     entry QR in the bottom corner (tap → the big QR), and inline stats "N registered | N saved"
 *   List 1: Edit profile, My registered events, Saved events, + Open scanner (only when
 *     GET /scanner/access says canScan)
 *   Pull to refresh reloads the profile data, the entry QR and scanner access.
 *   List 2: Notifications (with the unread count), Emergency contacts, Log out (clears the auth store → Login),
 *     Delete account (/delete-account, §4.1)
 *
 * Guests see a card asking them to log in instead.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Award,
  Bell,
  Images,
  KeyRound,
  Mail,
  Quote,
  Rocket,
  Users,
  Vote,
  Bookmark,
  CalendarCheck,
  ChevronRight,
  Siren,
  LogOut,
  Trash2,
  QrCode,
  ScanLine,
  User,
  UserPen,
  CircleHelp,
  Info,
  ShieldCheck,
  FileText,
  Instagram,
  Linkedin,
  Youtube,
  Camera,
  type LucideIcon,
} from 'lucide-react-native';
import { Jaali, PressableScale, TabScreen, TactileButton, TitleBar } from '../../src/components';
import { summit } from '../../src/data/placeholder';
import ENV from '../../src/config/env';
import {
  useEntryQrQuery,
  useEventsQuery,
  useMyPassesQuery,
  useNotificationsQuery,
  useMyInfluencerQuery,
  useScannerAccessQuery,
} from '../../src/data/queries';
import { EntryQrTile } from '../../src/features/entryQr/EntryQrViews';
import { ProfilePhotoEditor } from '../../src/features/account/ProfilePhotoEditor';
import { summitDateRange } from '../../src/features/home/Welcome';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { initials } from '../../src/lib/format';
import type { Profession } from '../../src/lib/schemas';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import { useBookmarkStore } from '../../src/store/bookmarkStore';
import {
  colors,
  fontFamily,
  iconStroke,
  minTouchTarget,
  palette,
  radius,
  spacing,
  typography,
} from '../../src/theme';



/** "I am a" on the pass card, as on the website's onboarding form (sentence case). */
const PROFESSION_LABEL: Record<Profession, string> = {
  COLLEGE_STUDENT: 'College student',
  SCHOOL_STUDENT: 'School student',
  PROFESSIONAL: 'Professional',
  ENTREPRENEUR: 'Entrepreneur',
  OTHER: 'Other',
};

const SUMMIT_DATES = summitDateRange(summit.startDate, summit.endDate);

const BAND = 84;
const AVATAR = 76;
const RING = 4;

export default function ProfileScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const { refetch: refetchPasses } = useMyPassesQuery();
  const { refetch: refetchEvents } = useEventsQuery();
  const { refetch: refetchQr } = useEntryQrQuery();
  const { refetch: refetchAccess } = useScannerAccessQuery();
  const { refetch: refetchNotifications } = useNotificationsQuery();
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const refetch = useCallback(
    () => Promise.all([refreshUser(), refetchPasses(), refetchEvents(), refetchQr(), refetchAccess(), refetchNotifications()]),
    [refreshUser, refetchPasses, refetchEvents, refetchQr, refetchAccess, refetchNotifications],
  );
  useFocusEffect(useCallback(() => {
    if (user) void refreshUser().catch(() => undefined);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && user) void refreshUser().catch(() => undefined);
    });
    return () => subscription.remove();
  }, [user?.id, refreshUser]));
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  return (
    <TabScreen
      header={<TitleBar title="Profile" />}
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={user ? onRefresh : undefined}
    >
      {user ? <SignedIn /> : <Guest />}
    </TabScreen>
  );
}

interface MenuItem {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  value?: string;
  /** Unread count, shown as a small lavender pill. */
  count?: number;
  danger?: boolean;
}

function SignedIn() {
  const user = useAuthStore(selectUser);
  const { data: scannerAccess } = useScannerAccessQuery();
  const { data: creator } = useMyInfluencerQuery();
  const hasScanner = scannerAccess?.canScan === true;
  const unread = useNotificationsQuery().data?.unreadCount ?? 0;
  const logout = useAuthStore((s) => s.logout);

  const { data: myPasses } = useMyPassesQuery();
  const activePass = myPasses?.passes.find((p) => p.status === 'ACTIVE' && p.type.kind === 'MAIN') ?? null;
  const pass = activePass ? { tierName: activePass.type.name } : null;
  const savedCount = useBookmarkStore((s) => s.ids.length);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const { data: events } = useEventsQuery();
  const registeredCount = (events ?? []).filter((e) => e.isRegistered).length;
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);

  useEffect(() => {
    void hydrateBookmarks();
  }, [hydrateBookmarks]);
  useEffect(() => setPhotoFailed(false), [user?.profilePhotoUrl]);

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
    mine.push({ icon: ScanLine, label: 'Open scanner', onPress: () => router.push('/scanner') });
  }
  const more: MenuItem[] = [
    { icon: Bell, label: 'Notifications', onPress: () => router.push('/notifications'), count: unread },
    { icon: Siren, label: 'Emergency contacts', onPress: () => router.push('/help') },
    { icon: Mail, label: 'Contact us', onPress: () => router.push('/contact') },
  ];
  const explore: MenuItem[] = [
    { icon: Award, label: 'Campus Ambassador', onPress: () => router.push('/ambassador') },
    ...(creator && creator.status !== 'NONE' && creator.event?.slug
      ? [
          {
            icon: Vote,
            label: 'Influencer Summit',
            onPress: () => router.push({ pathname: '/event/[id]', params: { id: creator.event!.slug } }),
          },
        ]
      : []),
    { icon: Images, label: 'Gallery', onPress: () => router.push('/gallery') },
    { icon: Quote, label: 'Testimonials', onPress: () => router.push('/testimonials') },
    { icon: Rocket, label: 'Startups', onPress: () => router.push('/startups') },
    { icon: Users, label: 'Organising team', onPress: () => router.push('/team') },
  ];
  const about: MenuItem[] = [
    { icon: Info, label: 'About E-Cell MNIT Jaipur', onPress: () => openLink('https://ecellmnit.org.in/about') },
    { icon: ShieldCheck, label: 'Privacy policy', onPress: () => openLink(ENV.PRIVACY_URL) },
    { icon: FileText, label: 'Terms and conditions', onPress: () => openLink(ENV.TERMS_URL) },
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
        </LinearGradient>

        <View style={styles.avatarRow}>
          <PressableScale onPress={() => setPhotoEditorOpen(true)} accessibilityRole="button" accessibilityLabel="Edit profile photo" style={styles.avatarRing}>
            <View style={styles.avatar}>
              {user.profilePhotoUrl && !photoFailed ? (
                <Image key={user.profilePhotoUrl} source={{ uri: user.profilePhotoUrl }} style={styles.profilePhoto} resizeMode="cover" onError={() => setPhotoFailed(true)} />
              ) : (
                <Text maxFontSizeMultiplier={1.3} style={styles.avatarText}>{initials(user.name) || '?'}</Text>
              )}
            </View>
            <View style={styles.photoEditIcon}><Camera size={14} color={colors.text} strokeWidth={iconStroke} /></View>
          </PressableScale>
          <View style={styles.identity}>
            <Text maxFontSizeMultiplier={1.3} style={styles.name} numberOfLines={2}>{user.name}</Text>
            <Text style={styles.institute} numberOfLines={1}>{subline}</Text>
          </View>
        </View>
        <View style={styles.passButtonRow}>
          <TactileButton
            label="Show my pass"
            onPress={() => router.push('/(tabs)/passes')}
            leftIcon={<QrCode size={18} color={colors.text} strokeWidth={iconStroke} />}
            accessibilityLabel={pass ? 'Show my pass' : 'Get a pass'}
          />
        </View>

        {/* Pass card details, with the small entry QR in the bottom corner. */}
        <View style={styles.cardFoot}>
          <View style={styles.facts}>
            {user.profession ? <Fact label="I am a" value={PROFESSION_LABEL[user.profession]} /> : null}
            <Fact label="Dates" value={SUMMIT_DATES} />
            <Fact label="Pass" value={pass ? pass.tierName : 'Not bought yet'} muted={!pass} />
          </View>
          <EntryQrTile />
        </View>

        <View style={styles.stats}>
          <Stat value={registeredCount} label="registered" onPress={openRegistered} />
          <View style={styles.statDivider} />
          <Stat value={savedCount} label="saved" onPress={openSaved} />
        </View>
      </View>
      <ProfilePhotoEditor visible={photoEditorOpen} onClose={() => setPhotoEditorOpen(false)} />

      <View style={styles.group}>
        <Text style={styles.groupTitle}>My activity</Text>
        <MenuList items={mine} />
      </View>
      <View style={styles.group}>
        <Text style={styles.groupTitle}>Explore</Text>
        <MenuList items={explore} />
      </View>
      <View style={styles.group}>
        <Text style={styles.groupTitle}>Help & notifications</Text>
        <MenuList items={more} />
      </View>
      <FaqSection />
      <FollowUs />
      <View style={styles.group}>
        <Text style={styles.groupTitle}>About</Text>
        <MenuList items={about} />
      </View>
      <View style={styles.group}>
        <Text style={styles.groupTitle}>Account</Text>
        <MenuList items={[
          {
            icon: KeyRound,
            label: user.hasPassword === false ? 'Set a password' : 'Change password',
            onPress: () => router.push('/password'),
          },
          { icon: LogOut, label: 'Log out', onPress: () => void onLogout(), danger: true },
          { icon: Trash2, label: 'Delete account', onPress: () => router.push('/delete-account'), danger: true },
        ]} />
      </View>
    </>
  );
}

function openLink(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

const PROFILE_FAQS: { question: string; answer?: string; url?: string }[] = [
  { question: 'About E-Cell, MNIT Jaipur', url: 'https://ecellmnit.org.in/' },
  { question: 'Where can I find my pass?', answer: 'Open the Passes tab or tap “Show my pass” above.' },
  { question: 'Where can I get help during the event?', answer: 'Open Emergency contacts above for on-campus assistance.' },
];

function FaqSection() {
  const [open, setOpen] = useState<number | null>(null);
  return <View style={styles.group}>
    <Text style={styles.groupTitle}>FAQs</Text>
    <View style={styles.list}>
      {PROFILE_FAQS.map((item, index) => <Pressable
        key={item.question}
        onPress={() => item.url ? openLink(item.url) : setOpen(open === index ? null : index)}
        accessibilityRole={item.url ? 'link' : 'button'}
        accessibilityState={item.url ? undefined : { expanded: open === index }}
        style={[styles.faqRow, index > 0 && styles.faqDivider]}
      >
        <CircleHelp size={20} color={colors.accent} strokeWidth={iconStroke} />
        <View style={styles.faqText}>
          <Text style={styles.rowLabel}>{item.question}</Text>
          {open === index && item.answer ? <Text style={styles.faqAnswer}>{item.answer}</Text> : null}
        </View>
        <ChevronRight size={18} color={colors.chevron} strokeWidth={iconStroke} style={open === index && styles.faqOpen} />
      </Pressable>)}
    </View>
  </View>;
}

const SOCIALS = [
  { label: 'LinkedIn', icon: Linkedin, url: 'https://www.linkedin.com/company/e-cell-mnit-jaipur' },
  { label: 'Instagram', icon: Instagram, url: 'https://www.instagram.com/e_cell_mnit/' },
  { label: 'YouTube', icon: Youtube, url: 'https://www.youtube.com/@ECellMNITJaipur' },
];

function FollowUs() {
  return <View style={styles.group}>
    <Text style={styles.groupTitle}>Follow us</Text>
    <View style={styles.socialRow}>
      {SOCIALS.map(({ label, icon: Icon, url }) => <PressableScale
        key={label}
        onPress={() => openLink(url)}
        accessibilityRole="link"
        accessibilityLabel={`Open ${label}`}
        style={styles.socialLink}
      >
        <Icon size={22} color={colors.accent} strokeWidth={iconStroke} />
        <Text style={styles.socialLabel}>{label}</Text>
      </PressableScale>)}
    </View>
  </View>;
}

function Fact({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={[styles.factValue, muted && styles.factMuted]} numberOfLines={2}>
        {value}
      </Text>
    </View>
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
      {items.map(({ icon: Icon, label, onPress, value, count, danger }, i) => (
        <PressableScale
          key={label}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={[label, value, count ? `${count} new` : null].filter(Boolean).join(', ')}
          style={styles.row}
        >
          {i < items.length - 1 ? <View pointerEvents="none" style={styles.divider} /> : null}
          <Icon size={20} color={danger ? colors.danger : colors.accent} strokeWidth={iconStroke} />
          <Text style={[styles.rowLabel, danger && styles.danger]}>{label}</Text>
          {value ? <Text style={styles.rowValue}>{value}</Text> : null}
          {count ? (
            <View style={styles.countPill}>
              <Text maxFontSizeMultiplier={1.3} style={styles.countText}>
                {count > 99 ? '99+' : count}
              </Text>
            </View>
          ) : null}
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
  badge: { backgroundColor: colors.profileSurface, borderRadius: radius.cardLg, borderWidth: 1, borderColor: colors.profileBorder, overflow: 'hidden' },
  band: { height: BAND, alignItems: 'center', overflow: 'hidden' },
  slot: {
    marginTop: 12,
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    opacity: 0.7,
  },
  // The photo and name share a row below the badge band.
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing['3'],
    paddingHorizontal: 20 - RING,
    paddingRight: 16,
    marginTop: -(AVATAR / 2 + RING),
    zIndex: 1,
  },
  passButtonRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, marginTop: spacing['2'] },
  avatarRing: { padding: RING, borderRadius: 24 + RING, backgroundColor: colors.profileSurface },
  photoEditIcon: { position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.profileSurface, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profilePhoto: { width: '100%', height: '100%' },
  avatarText: { fontFamily: fontFamily.display, fontSize: 30, color: colors.onAccent },
  identity: { flex: 1, paddingBottom: spacing['1'], gap: 2 },
  name: { ...typography.screenTitle, fontSize: 30, lineHeight: 30, color: colors.text },
  institute: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing['3'],
    paddingHorizontal: 20,
    marginTop: spacing['3'],
  },
  facts: { flex: 1, gap: 4 },
  fact: { flexDirection: 'row', alignItems: 'baseline', gap: spacing['2'] },
  factLabel: { width: 52, fontFamily: fontFamily.bodyMedium, fontSize: 12.5, color: colors.textTertiary },
  factValue: { flex: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.text },
  factMuted: { color: colors.textSecondary },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing['4'],
    marginHorizontal: 20,
    paddingVertical: spacing['2'],
    borderTopWidth: 1,
    borderTopColor: colors.profileBorder,
  },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6, minHeight: minTouchTarget, paddingTop: 10 },
  statDivider: { width: 1, height: 24, backgroundColor: colors.divider, marginRight: 16 },
  statValue: { fontFamily: fontFamily.displayBold, fontSize: 22, color: colors.text },
  statLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  pressed: { opacity: 0.7 },

  // Lists
  list: { backgroundColor: colors.profileSurface, borderRadius: radius.list, borderWidth: 1, borderColor: colors.profileBorder, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16 },
  divider: { position: 'absolute', left: INSET, right: 0, bottom: 0, height: 1, backgroundColor: colors.profileBorder },
  rowLabel: { flex: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.text },
  rowValue: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  countPill: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontFamily: fontFamily.bodyBold, fontSize: 12.5, color: colors.background },
  danger: { color: colors.danger },
  group: { gap: spacing['2'] },
  groupTitle: { fontFamily: fontFamily.displayBold, fontSize: 21, color: colors.text, marginLeft: 4 },
  faqRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, padding: 16 },
  faqDivider: { borderTopWidth: 1, borderTopColor: colors.profileBorder },
  faqText: { flex: 1, gap: 6 },
  faqAnswer: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  faqOpen: { transform: [{ rotate: '90deg' }] },
  socialRow: { flexDirection: 'row', gap: spacing['2'] },
  socialLink: { flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.profileSurface, borderRadius: radius.list, borderWidth: 1, borderColor: colors.profileBorder },
  socialLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.text },

  // Guest
  guestCard: { backgroundColor: colors.profileSurface, borderRadius: radius.cardLg, borderWidth: 1, borderColor: colors.profileBorder, padding: 20, gap: spacing['2'] },
  guestTitle: { ...typography.sectionTitle, color: colors.text, marginTop: spacing['2'] },
  guestCta: { marginTop: spacing['3'] },
  textLink: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  textLinkLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
});

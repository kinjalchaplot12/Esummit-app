/**
 * Profile — /profile
 *   Title bar: "Profile" left, logo right (replaces the usual Header)
 *   User card: Lavender initials avatar, name, college, primary pass badge, white QR button → Passes
 *   Stats: Registered · Saved · Certificates
 *   Menu: My registered events, Saved events, Certificates, Notifications, Help & FAQ
 *         + "Scan passes" → /scanner for volunteers / admins
 *   Outlined danger "Log out" → clears the auth store → Login
 *
 * Guests see a short prompt to log in instead.
 */

import React, { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Award,
  Bell,
  Bookmark,
  CalendarCheck,
  ChevronRight,
  CircleHelp,
  LogOut,
  QrCode,
  ScanLine,
  type LucideIcon,
} from 'lucide-react-native';
import { Badge, Button, LogoBox, TabScreen } from '../../src/components';
import { initials } from '../../src/lib/format';
import { selectHasScanner, selectUser, useAuthStore } from '../../src/store/authStore';
import { useBookmarkStore } from '../../src/store/bookmarkStore';
import { selectPass, usePassStore } from '../../src/store/passStore';
import { useRegistrationStore } from '../../src/store/registrationStore';
import {
  colors,
  fontFamily,
  fontSize,
  minTouchTarget,
  radius,
  screenPadding,
  spacing,
} from '../../src/theme';

const comingSoon = (what: string) => () => Alert.alert(what, 'Coming soon.');

export default function ProfileScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);

  return (
    <TabScreen header={<TitleBar />} contentStyle={styles.content}>
      {user ? <SignedIn /> : <Guest />}
    </TabScreen>
  );
}

function TitleBar() {
  return (
    <View style={styles.titleBar}>
      <Text style={styles.title} accessibilityRole="header">
        Profile
      </Text>
      <LogoBox />
    </View>
  );
}

function SignedIn() {
  const user = useAuthStore(selectUser);
  const hasScanner = useAuthStore(selectHasScanner);
  const logout = useAuthStore((s) => s.logout);

  const pass = usePassStore(selectPass);
  const hydratePass = usePassStore((s) => s.hydrate);
  const savedCount = useBookmarkStore((s) => s.ids.length);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const registeredCount = useRegistrationStore((s) => s.ids.length);
  const hydrateRegistrations = useRegistrationStore((s) => s.hydrate);

  useEffect(() => {
    void hydratePass();
    void hydrateBookmarks();
    void hydrateRegistrations();
  }, [hydratePass, hydrateBookmarks, hydrateRegistrations]);

  if (!user) return null;

  // User.year currently stores age (spec gap G1), so only the college line is shown.
  const subline = user.college ?? user.branch ?? user.email;

  const onLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const menu: { icon: LucideIcon; label: string; onPress: () => void }[] = [
    { icon: CalendarCheck, label: 'My registered events', onPress: () => router.push({ pathname: '/my-events', params: { list: 'registered' } }) },
    { icon: Bookmark, label: 'Saved events', onPress: () => router.push({ pathname: '/my-events', params: { list: 'saved' } }) },
    { icon: Award, label: 'Certificates', onPress: comingSoon('Certificates') },
    { icon: Bell, label: 'Notifications', onPress: comingSoon('Notifications') },
    { icon: CircleHelp, label: 'Help & FAQ', onPress: () => router.push('/help') },
  ];
  if (hasScanner) {
    menu.push({ icon: ScanLine, label: 'Scan passes', onPress: () => router.push('/scanner') });
  }

  return (
    <>
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(user.name) || '?'}</Text>
        </View>
        <View style={styles.userText}>
          <Text style={styles.name} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={styles.muted} numberOfLines={1}>
            {subline}
          </Text>
          <Badge label={pass ? pass.tierName : 'No pass yet'} tone={pass ? 'primary' : 'neutral'} style={styles.passBadge} />
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/passes')}
          accessibilityRole="button"
          accessibilityLabel={pass ? 'Show my pass QR code' : 'Get a pass'}
          style={({ pressed }) => [styles.qrButton, pressed && styles.pressed]}
        >
          <QrCode size={22} color={colors.onWhite} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.stats}>
        <Stat value={registeredCount} label="Registered" />
        <Stat value={savedCount} label="Saved" />
        <Stat value={0} label="Certificates" />
      </View>

      <View style={styles.menu}>
        {menu.map((item, i) => (
          <MenuRow key={item.label} {...item} last={i === menu.length - 1} />
        ))}
      </View>

      <Button
        label="Log out"
        variant="outline"
        onPress={() => void onLogout()}
        leftIcon={<LogOut size={18} color={colors.danger} strokeWidth={2} />}
        fullWidth
        style={styles.logout}
        labelColor={colors.danger}
      />
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function MenuRow({
  icon: Icon,
  label,
  onPress,
  last,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  last: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.pressed]}
    >
      <View style={styles.rowIcon}>
        <Icon size={18} color={colors.accent} strokeWidth={2} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <ChevronRight size={18} color={colors.textMuted} strokeWidth={2} />
    </Pressable>
  );
}

function Guest() {
  return (
    <View style={styles.guestCard}>
      <Text style={styles.name}>You are browsing as a guest</Text>
      <Text style={styles.muted}>Log in to register for events and see your pass.</Text>
      <Button label="Login" onPress={() => router.push('/(auth)/login')} fullWidth style={styles.cta} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingTop: spacing['2'],
    paddingBottom: spacing['4'],
    minHeight: minTouchTarget,
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },

  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['4'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.onAccent },
  userText: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.lg, color: colors.text },
  muted: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  passBadge: { marginTop: spacing['2'] },
  qrButton: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },

  stats: { flexDirection: 'row', gap: spacing['3'] },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingVertical: spacing['4'],
    gap: 2,
  },
  statValue: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text },
  statLabel: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },

  menu: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: spacing['4'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    minHeight: 60,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: fontSize.base, color: colors.text },

  logout: { borderColor: colors.danger, marginTop: spacing['2'] },

  guestCard: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['5'],
    gap: spacing['1'],
  },
  cta: { marginTop: spacing['4'] },
});

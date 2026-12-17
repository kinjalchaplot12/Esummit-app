/**
 * Notifications — /notifications (mobile-api-v1.md §13, mobile-app-guide.md §8)
 * The same notifications the website shows on My summit, newest first.
 *
 *   - Opening the list marks everything read (POST /users/me/notifications/read with no
 *     ids, like the website); the dots on the ones that were unread stay for this visit.
 *   - Tapping: an event link opens the event in the app; other links open in the browser.
 *   - Pull to refresh. No push notifications in v1.
 */

import React, { useEffect, useRef } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell,
  BellOff,
  CalendarCheck,
  CalendarClock,
  CalendarX2,
  ChevronRight,
  KeyRound,
  ListChecks,
  Megaphone,
  Trophy,
  UserMinus,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, EmptyState, ErrorState, Skeleton } from '../src/components';
import { queryKeys, useNotificationsQuery } from '../src/data/queries';
import { VOTE_HREF } from '../src/features/influencer/influencerModel';
import { notificationTarget, timeAgo } from '../src/features/notifications/notificationModel';
import type { AppNotification, NotificationList } from '../src/lib/schemas';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

const ICONS: Record<string, LucideIcon> = {
  REGISTERED: CalendarCheck,
  REGISTRATION_CANCELLED: CalendarX2,
  TEAM_CREATED: Users,
  TEAM_JOINED: Users,
  TEAM_MEMBER_JOINED: Users,
  TEAM_MEMBER_LEFT: UserMinus,
  TEAM_REMOVED: UserMinus,
  TEAM_LEADER_CHANGED: Users,
  TEAM_READY: Users,
  TEAM_DELETED: UserMinus,
  RESULTS_UPDATED: Trophy,
  PHASE_ASSIGNED: ListChecks,
  EVENT_CHANGED: CalendarClock,
  CA_APPLIED: Megaphone,
  CA_APPROVED: Megaphone,
  CA_REJECTED: Megaphone,
  CA_REMOVED: Megaphone,
  CA_REWARD: Megaphone,
  ACCESS_GRANTED: KeyRound,
};

export default function NotificationsScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const queryClient = useQueryClient();
  const query = useNotificationsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  // The ones unread when the list was first shown keep their dot for this visit.
  const unreadOnOpen = useRef<Set<string> | null>(null);
  if (query.data && unreadOnOpen.current === null) {
    unreadOnOpen.current = new Set(query.data.notifications.filter((n) => !n.readAt).map((n) => n.id));
  }

  // Opening the list marks everything read, like the website.
  const marked = useRef(false);
  const unread = query.data?.unreadCount ?? 0;
  useEffect(() => {
    if (marked.current || unread === 0) return;
    marked.current = true;
    const key = queryKeys.notifications(user?.id ?? 'guest');
    api
      .markNotificationsRead()
      .then(() => {
        const now = new Date().toISOString();
        queryClient.setQueryData<NotificationList>(key, (old) =>
          old
            ? { unreadCount: 0, notifications: old.notifications.map((n) => (n.readAt ? n : { ...n, readAt: now })) }
            : old,
        );
      })
      .catch(() => {
        marked.current = false; // try again next time
      });
  }, [unread, queryClient, user?.id]);

  let body: React.ReactNode;
  if (query.isPending) {
    body = (
      <View style={styles.list}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.row, i > 0 && styles.rowDivider]}>
            <Skeleton width={22} height={22} borderRadius={radius.sm} />
            <View style={styles.text}>
              <Skeleton width="70%" height={14} />
              <Skeleton width="90%" height={12} />
            </View>
          </View>
        ))}
      </View>
    );
  } else if (query.isError) {
    body = <ErrorState title="Could not load notifications" onRetry={() => void query.refetch()} />;
  } else if (query.data.notifications.length === 0) {
    body = (
      <EmptyState
        icon={BellOff}
        title="No notifications yet"
        message="Updates about your registrations, teams and results show up here."
      />
    );
  } else {
    body = (
      <View style={styles.list}>
        {query.data.notifications.map((n, i) => (
          <NotificationRow key={n.id} n={n} first={i === 0} wasUnread={unreadOnOpen.current?.has(n.id) ?? !n.readAt} />
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accentText}
            colors={[colors.accentText]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <BackTitle title="Notifications" size={40} fallback="/(tabs)/profile" />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function NotificationRow({ n, first, wasUnread }: { n: AppNotification; first: boolean; wasUnread: boolean }) {
  const Icon = ICONS[n.type] ?? Bell;
  const target = notificationTarget(n.link, n.url);
  const open = () => {
    if (target.kind === 'event') router.push({ pathname: '/event/[id]', params: { id: target.slug } });
    else if (target.kind === 'ambassador') router.push('/ambassador');
    else if (target.kind === 'vote') {
      if (target.category) router.push({ pathname: '/vote/[slug]', params: { slug: target.category } });
      else router.push(VOTE_HREF);
    }
    else if (target.kind === 'browser') void Linking.openURL(target.url).catch(() => undefined);
  };
  const when = timeAgo(n.createdAt);

  return (
    <Pressable
      onPress={target.kind === 'none' ? undefined : open}
      disabled={target.kind === 'none'}
      accessibilityRole={target.kind === 'none' ? 'text' : target.kind === 'browser' ? 'link' : 'button'}
      accessibilityLabel={[wasUnread ? 'New' : null, n.title, n.body, when].filter(Boolean).join('. ')}
      style={({ pressed }) => [styles.row, !first && styles.rowDivider, pressed && styles.pressed]}
    >
      <View style={styles.iconCol}>
        <Icon size={22} color={colors.accent} strokeWidth={iconStroke} />
        {wasUnread ? <View style={styles.dot} /> : null}
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, wasUnread && styles.titleUnread]}>{n.title}</Text>
        {n.body ? <Text style={styles.bodyText}>{n.body}</Text> : null}
        <Text style={styles.time}>{when}</Text>
      </View>
      {target.kind !== 'none' ? <ChevronRight size={18} color={colors.chevron} strokeWidth={iconStroke} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { flex: 1, paddingHorizontal: screenPadding },
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { opacity: 0.75 },
  iconCol: { width: 22, paddingTop: 1 },
  dot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.accentText,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  text: { flex: 1, gap: 3 },
  title: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.textSecondary },
  titleUnread: { fontFamily: fontFamily.bodySemiBold, color: colors.text },
  bodyText: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  time: { fontFamily: fontFamily.bodyMedium, fontSize: 12.5, color: colors.textTertiary, marginTop: 2 },
});

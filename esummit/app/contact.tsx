/**
 * Contact us — /contact (mobile-app-guide.md §9B, mobile-api-v1.md §17).
 * Opened from Profile → Contact us and from the sign-in screen.
 *
 *   The message form (topics + "Send message") is switched off for now; this screen shows
 *   only the team from GET /contact, grouped by category (contactModel.ts): heads as full
 *   cards, then managers as smaller cards; only the details that aren't null
 *   (email → mail app, phone → WhatsApp, LinkedIn). Pull to refresh.
 */

import React, { useMemo } from 'react';
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Linkedin, Mail, MessageCircle, Users } from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, EmptyState, ErrorState, Skeleton } from '../src/components';
import { groupContactPeople, whatsAppUrl } from '../src/features/contact/contactModel';
import type { ContactPerson } from '../src/lib/schemas';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

export default function ContactScreen(): React.JSX.Element {
  const info = useQuery({ queryKey: ['contact'], queryFn: () => api.getContact() });
  const groups = useMemo(() => groupContactPeople(info.data?.people ?? []), [info.data?.people]);
  const { refreshing, onRefresh } = usePullToRefresh(info.refetch);

  let body: React.ReactNode;
  if (info.isPending) {
    body = (
      <View style={styles.gap} accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
        <Skeleton height={110} borderRadius={16} />
        <Skeleton height={110} borderRadius={16} />
        <Skeleton height={110} borderRadius={16} />
      </View>
    );
  } else if (info.isError) {
    body = <ErrorState title="Could not load contacts" onRetry={() => void info.refetch()} />;
  } else if (groups.length === 0) {
    body = <EmptyState icon={Users} title="Team coming soon" message="The people you can reach about E-Summit will appear here." />;
  } else {
    body = (
      <View style={styles.team}>
        {groups.map((g) => (
          <View key={g.title} style={styles.group}>
            <Text style={styles.groupTitle} accessibilityRole="header">
              {g.title}
            </Text>
            {g.heads.map((p) => (
              <PersonCard key={p.id} person={p} />
            ))}
            {g.managers.map((p) => (
              <PersonCard key={p.id} person={p} small />
            ))}
          </View>
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.flex}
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
        <BackTitle title="Contact us" size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PersonCard({ person: p, small = false }: { person: ContactPerson; small?: boolean }) {
  const wa = p.phone ? whatsAppUrl(p.phone) : null;
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  const size = small ? 40 : 56;
  return (
    <View style={[styles.card, small && styles.cardSmall]}>
      <View style={styles.cardTop}>
        {p.photoUrl ? (
          <Image source={{ uri: p.photoUrl }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        ) : (
          <View style={[styles.initial, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[styles.initialText, small && styles.initialSmall]}>{p.name.trim().charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.cardText}>
          <Text style={[styles.name, small && styles.nameSmall]}>{p.name}</Text>
          {p.roleTitle ? <Text style={styles.role}>{p.roleTitle}</Text> : null}
        </View>
      </View>
      {p.email || wa || p.linkedinUrl ? (
        <View style={styles.actions}>
          {p.email ? (
            <Action icon={Mail} label="Email" a11y={`Email ${p.name}`} onPress={() => open(`mailto:${p.email}`)} />
          ) : null}
          {wa ? <Action icon={MessageCircle} label="WhatsApp" a11y={`WhatsApp ${p.name}`} onPress={() => open(wa)} /> : null}
          {p.linkedinUrl ? (
            <Action icon={Linkedin} label="LinkedIn" a11y={`Open ${p.name}'s LinkedIn`} onPress={() => open(p.linkedinUrl as string)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Action({
  icon: Icon,
  label,
  a11y,
  onPress,
}: {
  icon: typeof Mail;
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Icon size={16} color={colors.accent} strokeWidth={iconStroke} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding, gap: spacing['8'] },
  gap: { gap: spacing['4'] },
  team: { gap: spacing['6'] },
  group: { gap: spacing['3'] },
  groupTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 16, gap: spacing['3'] },
  cardSmall: { padding: 12, marginHorizontal: spacing['4'] },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  cardText: { flex: 1, gap: 2 },
  initial: { backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  initialText: { fontFamily: fontFamily.bodySemiBold, fontSize: 22, color: colors.accent },
  initialSmall: { fontSize: 16 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  nameSmall: { fontSize: 14, lineHeight: 20 },
  role: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceRaised,
  },
  actionText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.text },
  pressed: { opacity: 0.8 },
});

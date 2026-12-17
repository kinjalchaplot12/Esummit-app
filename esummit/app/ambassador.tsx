/**
 * Campus Ambassador — /ambassador (mobile-app-guide.md §9, mobile-api-v1.md §14).
 * Profile → Campus Ambassador, and notifications that link to /ca.
 *
 *   NONE: "Become a Campus Ambassador": tagline, top rewards, steps; Apply (in-app form,
 *     /ambassador-apply) when applicationsOpen, else "Applications are closed right now".
 *   PENDING: "Your application is under review" + a summary of the application.
 *   APPROVED: code (Copy), link (Copy, Share), WhatsApp message (Copy, Open WhatsApp),
 *     Instagram story steps, tasks, numbers + rank, top-N line and rewards, milestone tiers
 *     (only if any), people referred, Leaderboard.
 *   REJECTED / REMOVED: "You're not part of the programme." No Apply.
 *   `missing` contains instagram: a reminder card with a box to add it (§14.3).
 * Every word about the programme comes from the server.
 */

import React, { useState } from 'react';
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { Award, Check, Copy, MessageCircle, Share2, Trophy } from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, ErrorState, Input, Skeleton, SoftButton, TactileButton } from '../src/components';
import { useAmbassadorQuery } from '../src/data/queries';
import { nextTierLine, rankLabel, topLine, whatsAppShare } from '../src/features/ambassador/ambassadorModel';
import { errorMessage, fieldErrors } from '../src/lib/errors';
import type { AmbassadorOverview, TitleText } from '../src/lib/schemas';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

export default function AmbassadorScreen(): React.JSX.Element {
  const q = useAmbassadorQuery();
  const { refreshing, onRefresh } = usePullToRefresh(q.refetch);

  let body: React.ReactNode;
  if (q.isPending) {
    body = (
      <View style={styles.gap}>
        <Skeleton height={160} borderRadius={radius.list} />
        <Skeleton height={220} borderRadius={radius.list} />
      </View>
    );
  } else if (q.isError) {
    body = <ErrorState title="Could not load this" onRetry={() => void q.refetch()} />;
  } else {
    const d = q.data;
    body = (
      <View style={styles.gap}>
        {d.missing.includes('instagram') ? <MissingInstagram /> : null}
        {d.status === 'APPROVED' && d.ambassador ? (
          <Approved data={d} />
        ) : d.status === 'PENDING' ? (
          <Pending data={d} />
        ) : d.status === 'NONE' ? (
          <Become data={d} />
        ) : (
          <View style={styles.card}>
            <Text style={styles.text}>You're not part of the programme.</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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
        <BackTitle title="Campus Ambassador" size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function List({ items }: { items: TitleText[] }) {
  return (
    <View style={styles.list}>
      {items.map((it) => (
        <View key={it.title} style={styles.item}>
          <Text style={styles.itemTitle}>{it.title}</Text>
          {it.text ? <Text style={styles.text}>{it.text}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function Become({ data: d }: { data: AmbassadorOverview }) {
  return (
    <>
      <View style={styles.card}>
        <Award size={28} color={colors.accent} strokeWidth={iconStroke} />
        <Text style={styles.cardTitle}>Become a Campus Ambassador</Text>
        {d.program.tagline ? <Text style={styles.text}>{d.program.tagline}</Text> : null}
      </View>
      {d.program.topRewards.length ? (
        <Section title={`Rewards for the top ${d.program.topCount}`}>
          <List items={d.program.topRewards} />
        </Section>
      ) : null}
      {d.program.steps.length ? (
        <Section title="How it works">
          <List items={d.program.steps} />
        </Section>
      ) : null}
      {d.applicationsOpen ? (
        <TactileButton label="Apply" size="lg" fullWidth onPress={() => router.push('/ambassador-apply')} />
      ) : (
        <Text style={styles.muted}>Applications are closed right now.</Text>
      )}
    </>
  );
}

function Pending({ data: d }: { data: AmbassadorOverview }) {
  const a = d.application;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Your application is under review</Text>
      <Text style={styles.text}>We'll send you a notification and an email when it's approved.</Text>
      {a ? (
        <View style={styles.facts}>
          <Fact label="College" value={a.college} />
          <Fact label="City" value={a.city} />
          {a.yearOfStudy ? <Fact label="Year" value={a.yearOfStudy} /> : null}
          {a.instagram ? <Fact label="Instagram" value={a.instagram} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Approved({ data: d }: { data: AmbassadorOverview }) {
  const a = d.ambassador!;
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (what: string, text: string) => {
    await Clipboard.setStringAsync(text).catch(() => undefined);
    setCopied(what);
    setTimeout(() => setCopied((c) => (c === what ? null : c)), 2000);
  };
  const openWhatsApp = async () => {
    const { app, web } = whatsAppShare(a.whatsappMessage);
    try {
      await Linking.openURL(app);
    } catch {
      await Linking.openURL(web).catch(() => undefined);
    }
  };
  const top = d.program.topCount;

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.label}>Your code</Text>
        <Text style={styles.code} selectable>
          {a.code}
        </Text>
        <View style={styles.row}>
          <SoftButton label={copied === 'code' ? 'Copied' : 'Copy code'} icon={copied === 'code' ? Check : Copy} onPress={() => void copy('code', a.code)} />
        </View>
        <Text style={styles.label}>Your link</Text>
        <Text style={styles.link} selectable>
          {a.link}
        </Text>
        <View style={styles.row}>
          <SoftButton label={copied === 'link' ? 'Copied' : 'Copy link'} icon={copied === 'link' ? Check : Copy} onPress={() => void copy('link', a.link)} />
          <SoftButton label="Share" icon={Share2} onPress={() => void Share.share({ message: a.shareMessage }).catch(() => undefined)} />
        </View>
      </View>

      <Section title="Your numbers">
        <View style={styles.stats}>
          <Stat value={String(a.stats.passPeople)} label="bought a pass" />
          <Stat value={String(a.stats.registrations)} label="event registrations by your people" />
          <Stat value={String(a.stats.signups)} label="signed up with your code" />
          <Stat value={rankLabel(a.rank, a.totalAmbassadors)} label="your rank" />
        </View>
      </Section>

      <Section title={`Top ${top}`}>
        <Text style={styles.text}>{topLine(a.inTopCount, a.placesToTopCount, top)}</Text>
        {d.program.topRewards.length ? <List items={d.program.topRewards} /> : null}
        <SoftButton label="Leaderboard" icon={Trophy} onPress={() => router.push('/leaderboard')} />
      </Section>

      {a.tiers.length ? (
        <Section title="Milestones">
          {a.currentTier ? <Text style={styles.text}>You're at {a.currentTier.name}.</Text> : null}
          {a.nextTier ? <Text style={styles.text}>{nextTierLine(a.nextTier)}</Text> : null}
          {a.tiers.map((t) => (
            <Text key={t.id} style={styles.muted}>
              {t.name}
              {t.reward ? `: ${t.reward}` : ''}
            </Text>
          ))}
        </Section>
      ) : null}

      <Section title="Message your WhatsApp groups">
        <Text style={styles.message} selectable>
          {a.whatsappMessage}
        </Text>
        <View style={styles.row}>
          <SoftButton
            label={copied === 'wa' ? 'Copied' : 'Copy'}
            icon={copied === 'wa' ? Check : Copy}
            onPress={() => void copy('wa', a.whatsappMessage)}
          />
          <SoftButton label="Open WhatsApp" icon={MessageCircle} onPress={() => void openWhatsApp()} />
        </View>
      </Section>

      {d.program.storySteps.length ? (
        <Section title="Instagram story">
          {d.program.storySteps.map((s, i) => (
            <View key={s} style={styles.step}>
              <Text style={styles.stepNo}>{i + 1}</Text>
              <Text style={[styles.text, styles.flex]}>{s}</Text>
            </View>
          ))}
        </Section>
      ) : null}

      {d.program.responsibilities.length ? (
        <Section title="Your tasks">
          <List items={d.program.responsibilities} />
        </Section>
      ) : null}

      <Section title="People who joined with your code">
        {a.people.length === 0 ? (
          <Text style={styles.muted}>No one yet. Share your link to get started.</Text>
        ) : (
          a.people.map((p, i) => (
            <View key={`${p.name}-${i}`} style={styles.person}>
              <Text style={[styles.itemTitle, styles.flex]}>{p.name}</Text>
              <Text style={styles.muted}>
                {p.removed
                  ? "Removed (doesn't count)"
                  : p.pending
                    ? "Hasn't finished signing up"
                    : [p.hasPass ? 'Has a pass' : null, `${p.events} ${p.events === 1 ? 'event' : 'events'}`]
                        .filter(Boolean)
                        .join(', ')}
              </Text>
            </View>
          ))
        )}
      </Section>
    </>
  );
}

function MissingInstagram() {
  const queryClient = useQueryClient();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!value.trim() || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.addAmbassadorDetails({ instagram: value.trim() });
      await queryClient.invalidateQueries({ queryKey: ['ambassador'] });
    } catch (err) {
      setError(fieldErrors(err).instagram ?? errorMessage(err, 'Could not save it. Please try again.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[styles.card, styles.warn]}>
      <Text style={styles.cardTitle}>One detail missing: add your Instagram ID</Text>
      <Input label="Instagram ID" placeholder="@yourname" value={value} onChangeText={setValue} error={error} autoCapitalize="none" autoCorrect={false} maxLength={200} />
      <SoftButton label={busy ? 'Saving…' : 'Save'} onPress={() => void save()} disabled={busy || !value.trim()} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding },
  gap: { gap: spacing['4'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 18, gap: spacing['3'] },
  warn: { borderWidth: 1, borderColor: colors.warning },
  cardTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, lineHeight: 24, color: colors.text },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  muted: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textTertiary },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textTertiary },
  code: { fontFamily: fontFamily.bodySemiBold, fontSize: 32, lineHeight: 38, color: colors.accentText },
  link: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  message: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 12,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  list: { gap: spacing['3'] },
  item: { gap: 2 },
  itemTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.text },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['3'] },
  stat: { flexBasis: '45%', flexGrow: 1, backgroundColor: colors.surfaceRaised, borderRadius: 14, padding: 12, gap: 2 },
  statValue: { fontFamily: fontFamily.bodySemiBold, fontSize: 22, color: colors.text },
  statLabel: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  step: { flexDirection: 'row', gap: spacing['3'], alignItems: 'flex-start' },
  stepNo: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accentText, width: 18 },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  facts: { gap: 6 },
  fact: { flexDirection: 'row', gap: 12 },
  factLabel: { width: 84, fontFamily: fontFamily.body, fontSize: 13, color: colors.textTertiary },
  factValue: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.text },
});

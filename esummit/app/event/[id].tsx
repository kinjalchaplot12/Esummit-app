/**
 * Event page — /event/[slug] (mobile-app-guide.md §5.2–5.6)
 *   Banner (image or primary fill), back / share / bookmark, date badge, title.
 *   Info grid: date, time, venue, seats / team size. Who can join.
 *   Action area, picked by §5.3 (first match wins) from GET /events/{slug}/participation:
 *     Influencer Summit box → signed out → profile incomplete → not eligible →
 *     team card → registered alone → closed → Register / Create team / Join with code
 *   Formatted description, documents (open in the browser), rounds.
 * Every action calls the real endpoint, shows the server's message on failure,
 * and reloads participation + event lists afterwards. Uploads happen on the website for now.
 */

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bookmark,
  CircleCheck,
  CircleX,
  Crown,
  ExternalLink,
  FileText,
  Lock,
  Share2,
  type LucideIcon,
} from 'lucide-react-native';
import { api } from '../../src/api/client';
import { Badge, Button, ErrorState, PressableScale } from '../../src/components';
import ENV from '../../src/config/env';
import { useEventQuery, useInvalidateEvent, useParticipationQuery } from '../../src/data/queries';
import { EntrySheet, type EntryKind, type EntryValues } from '../../src/features/events/EntrySheet';
import { FormattedText } from '../../src/features/events/FormattedText';
import { eligibilityLabel, istParts, timeLabel, type AppEvent } from '../../src/features/events/model';
import { AppApiError, errorMessage } from '../../src/lib/errors';
import { formatShortDate } from '../../src/lib/format';
import type { EventDocument, Participation, Team } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectIsBookmarked, useBookmarkStore } from '../../src/store/bookmarkStore';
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
  const slug = decodeURIComponent(id ?? '');
  const insets = useSafeAreaInsets();

  const eventQuery = useEventQuery(slug);
  const partQuery = useParticipationQuery(slug);
  const { refreshing, onRefresh } = usePullToRefresh(() =>
    Promise.all([eventQuery.refetch(), partQuery.refetch()]),
  );

  const bookmarked = useBookmarkStore(selectIsBookmarked(slug));
  const toggleBookmark = useBookmarkStore((s) => s.toggle);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  useEffect(() => {
    hydrateBookmarks();
  }, [hydrateBookmarks]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/events'));

  if (eventQuery.isPending) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </SafeAreaView>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    const notFound = eventQuery.error instanceof AppApiError && eventQuery.error.statusCode === 404;
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        {notFound ? (
          <View style={styles.missing}>
            <Text style={styles.sectionTitle}>Event not found</Text>
            <Text style={styles.body}>It may have been removed or renamed.</Text>
            <Button label="Back to events" onPress={goBack} />
          </View>
        ) : (
          <ErrorState
            title="Could not load this event"
            message={errorMessage(eventQuery.error, "Couldn't load. Check your connection.")}
            onRetry={() => void eventQuery.refetch()}
          />
        )}
      </SafeAreaView>
    );
  }

  const { event, documents } = eventQuery.data;

  const share = () => {
    const when = event.istDate ? `${formatShortDate(event.istDate)}, ${event.startTime}` : 'date to be announced';
    Share.share({
      title: event.name,
      message: `${event.name} at E-Summit ’27 — ${when}, ${event.venue}`,
    }).catch(() => undefined);
  };

  const dayBadge = event.dateTba
    ? 'Coming soon'
    : event.day
      ? `Day ${event.day} · ${formatShortDate(event.istDate!)}`
      : formatShortDate(event.istDate!);
  const who = eligibilityLabel(event.eligibleProfessions);
  const teamsAllowed = event.registrationMode !== 'INDIVIDUAL_ONLY';
  const rounds = partQuery.data?.event.rounds ?? [];

  return (
    <View style={styles.safe}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['8'] }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {/* ── Banner ─────────────────────────────────────────── */}
        <View style={[styles.banner, { height: BANNER_HEIGHT + insets.top }]}>
          {event.bannerImage ? (
            <Image source={{ uri: event.bannerImage }} style={StyleSheet.absoluteFill} resizeMode="cover" />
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
                onPress={() => toggleBookmark(event.slug)}
                label={bookmarked ? 'Remove bookmark' : 'Bookmark event'}
                active={bookmarked}
              />
            </View>
          </View>

          <View style={styles.bannerText}>
            <View style={styles.darkBadge}>
              <Text style={styles.darkBadgeText}>{dayBadge}</Text>
            </View>
            <Text style={styles.title} accessibilityRole="header" numberOfLines={3}>
              {event.name}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* ── Info grid ────────────────────────────────────── */}
          <View style={styles.grid}>
            <InfoCell
              label="Date"
              value={event.istDate ? formatShortDate(event.istDate) : 'To be announced'}
            />
            <InfoCell label="Time (IST)" value={event.dateTba ? 'To be announced' : timeLabel(event)} />
            <InfoCell label="Venue" value={event.venue} />
            {teamsAllowed ? (
              <InfoCell
                label="Team size"
                value={
                  event.minTeamSize === event.maxTeamSize
                    ? `${event.maxTeamSize} members`
                    : `${event.minTeamSize}–${event.maxTeamSize} members`
                }
                highlight
              />
            ) : (
              <InfoCell
                label="Seats left"
                value={event.seatsLeft === null ? 'Open entry' : `${event.seatsLeft} of ${event.capacity}`}
                highlight
              />
            )}
          </View>

          {who ? (
            <View style={styles.notice}>
              <Lock size={16} color={colors.accent} strokeWidth={2} />
              <Text style={styles.noticeText}>{who}</Text>
            </View>
          ) : null}

          {/* ── Action area (§5.3) ───────────────────────────── */}
          <ActionArea event={event} query={partQuery} />

          {/* ── About ────────────────────────────────────────── */}
          {event.description.trim() ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <FormattedText text={event.description} />
            </View>
          ) : null}

          {/* ── Documents ────────────────────────────────────── */}
          {documents.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Documents</Text>
              {documents.map((d) => (
                <DocumentRow key={d.id} doc={d} />
              ))}
            </View>
          ) : null}

          {/* ── Rounds overview ──────────────────────────────── */}
          {rounds.length > 0 && !partQuery.data?.track ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Rounds</Text>
              {rounds.map((r) => (
                <View key={r.number} style={styles.roundRow}>
                  <Text style={styles.roundNumber}>{r.number}</Text>
                  <View style={styles.flex}>
                    <Text style={styles.roundName}>{r.name}</Text>
                    <Text style={styles.small}>
                      {r.submissionKind === 'FILE'
                        ? 'Upload a file'
                        : r.submissionKind === 'LINK'
                          ? 'Share a link'
                          : 'No submission'}
                      {r.isOnCampus ? ' · On campus' : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Action area ──────────────────────────────────────────────────────────────

function ActionArea({
  event,
  query,
}: {
  event: AppEvent;
  query: ReturnType<typeof useParticipationQuery>;
}) {
  const invalidate = useInvalidateEvent();
  const [sheet, setSheet] = useState<EntryKind | null>(null);
  const [busy, setBusy] = useState(false);

  if (query.isPending) {
    return (
      <Card>
        <ActivityIndicator color={colors.accent} />
      </Card>
    );
  }
  if (query.isError || !query.data) {
    return (
      <Card>
        <Text style={styles.body}>{errorMessage(query.error, "Couldn't load your registration status.")}</Text>
        <Button label="Try again" variant="outline" size="sm" onPress={() => void query.refetch()} />
      </Card>
    );
  }

  const p = query.data;
  const slug = event.slug;
  const reload = () => invalidate(slug);

  /** Runs one action; shows the server's message on failure. */
  const run = async (action: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    try {
      await action();
      await reload();
      if (success) Alert.alert('Done', success);
    } catch (err) {
      handleError(err);
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const submitEntry = async (v: EntryValues) => {
    if (sheet === 'register') await api.registerForEvent(slug, v.startup);
    else if (sheet === 'create') {
      const { team } = await api.createTeam(slug, v.teamName!, v.startup);
      setSheet(null);
      await reload();
      shareJoinCode(team.name, team.joinCode ?? '', p.event.title);
      return;
    } else if (sheet === 'join') await api.joinTeam(slug, v.joinCode!);
    setSheet(null);
    await reload();
  };

  const register = () => {
    if (p.event.asksStartupDetails) setSheet('register');
    else void run(() => api.registerForEvent(slug), "You're registered. We've sent you a confirmation email.");
  };

  const cancel = () =>
    Alert.alert('Cancel registration?', `You will lose your place in ${p.event.title}.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel registration',
        style: 'destructive',
        onPress: () => void run(() => api.cancelRegistration(slug), 'Your registration was cancelled.'),
      },
    ]);

  let content: React.ReactNode;

  if (event.feature === 'INFLUENCER_SUMMIT' && p.influencerSummit != null) {
    content = (
      <Card>
        <Text style={styles.cardTitle}>Influencer Summit</Text>
        <Text style={styles.body}>
          Creator applications and voting are on the E-Summit website for now.
        </Text>
        <Button
          label="Open on the website"
          variant="outline"
          onPress={() => Linking.openURL(ENV.WEBSITE_URL).catch(() => undefined)}
        />
      </Card>
    );
  } else if (!p.signedIn) {
    content = (
      <Card>
        <Text style={styles.cardTitle}>Log in to register</Text>
        <Text style={styles.body}>Use the same account as the E-Summit website.</Text>
        <Button
          label="Log in"
          onPress={() => router.push({ pathname: '/(auth)/login', params: { next: `/event/${slug}` } })}
        />
      </Card>
    );
  } else if (p.onboardingCompleted === false) {
    content = (
      <Card>
        <Text style={styles.cardTitle}>Complete your profile to register</Text>
        <Text style={styles.body}>It takes a minute, and you only do it once.</Text>
        <Button label="Complete profile" onPress={() => router.push('/complete-profile')} />
      </Card>
    );
  } else if (p.eligible === false) {
    content = (
      <Card>
        <Text style={styles.cardTitle}>
          {eligibilityLabel(event.eligibleProfessions) ?? "You can't register for this event"}
        </Text>
        <Text style={styles.body}>Your profile doesn't match who this event is for.</Text>
      </Card>
    );
  } else if (p.team) {
    content = (
      <TeamCard
        team={p.team}
        participation={p}
        busy={busy}
        onLeave={() =>
          Alert.alert(
            'Leave team?',
            p.team!.isLeader && p.team!.members.length === 1
              ? 'You are the only member, so the team will be deleted.'
              : `You will no longer be part of ${p.team!.name}.`,
            [
              { text: 'Stay', style: 'cancel' },
              { text: 'Leave', style: 'destructive', onPress: () => void run(() => api.leaveTeam(slug)) },
            ],
          )
        }
        onRemove={(userId, name) =>
          Alert.alert('Remove member?', `${name} will be removed from ${p.team!.name}.`, [
            { text: 'Keep', style: 'cancel' },
            {
              text: 'Remove',
              style: 'destructive',
              onPress: () => void run(() => api.removeTeamMember(slug, userId)),
            },
          ])
        }
      />
    );
  } else if (p.registered) {
    content = (
      <Card>
        <View style={styles.row}>
          <CircleCheck size={22} color={colors.success} strokeWidth={2} />
          <Text style={styles.cardTitle}>You're registered</Text>
        </View>
        {p.startup ? (
          <Text style={styles.small}>
            {p.startup.startupName} · {p.startup.companyName}
          </Text>
        ) : null}
        {p.event.registrationOpen ? (
          <Button label="Cancel registration" variant="outline" onPress={cancel} loading={busy} disabled={busy} />
        ) : null}
      </Card>
    );
  } else if (!p.event.registrationOpen) {
    content = (
      <Card>
        <Text style={styles.cardTitle}>Registration is closed</Text>
        {event.dateTba ? <Text style={styles.body}>Check back when the date is announced.</Text> : null}
      </Card>
    );
  } else {
    const mode = p.event.registrationMode;
    content = (
      <Card>
        <Text style={styles.cardTitle}>
          {mode === 'TEAM_ONLY' ? 'Take part as a team' : 'Registration is open'}
        </Text>
        {mode !== 'INDIVIDUAL_ONLY' ? (
          <Text style={styles.body}>
            Teams of {p.event.minTeamSize === p.event.maxTeamSize ? p.event.maxTeamSize : `${p.event.minTeamSize}–${p.event.maxTeamSize}`}.
            {' '}Create a team and share its code, or join a friend's team with their code.
          </Text>
        ) : null}
        {mode !== 'TEAM_ONLY' ? (
          <Button
            label={mode === 'INDIVIDUAL_OR_TEAM' ? 'Register alone' : 'Register'}
            onPress={register}
            loading={busy}
            disabled={busy}
            size="lg"
          />
        ) : null}
        {mode !== 'INDIVIDUAL_ONLY' ? (
          <View style={styles.row}>
            <Button label="Create a team" variant="outline" onPress={() => setSheet('create')} disabled={busy} style={styles.flex} />
            <Button label="Join with a code" variant="outline" onPress={() => setSheet('join')} disabled={busy} style={styles.flex} />
          </View>
        ) : null}
      </Card>
    );
  }

  return (
    <>
      {content}
      {p.track && (p.registered || p.team) ? <RoundsTrack track={p.track} /> : null}
      {p.event.requiresSubmission && (p.registered || p.team) ? (
        <Card>
          <Text style={styles.cardTitle}>Submissions</Text>
          <Text style={styles.body}>
            {p.event.submissionDeadline
              ? `Deadline: ${deadlineLabel(p.event.submissionDeadline)}. `
              : ''}
            Upload your work on the E-Summit website for now.
          </Text>
          <Button
            label="Open the website"
            variant="text"
            onPress={() => Linking.openURL(ENV.WEBSITE_URL).catch(() => undefined)}
          />
        </Card>
      ) : null}
      <EntrySheet
        kind={sheet}
        eventTitle={p.event.title}
        asksStartupDetails={p.event.asksStartupDetails}
        onClose={() => setSheet(null)}
        onSubmit={submitEntry}
      />
    </>
  );
}

function handleError(err: unknown) {
  if (err instanceof AppApiError && err.code === 'ONBOARDING_REQUIRED') {
    Alert.alert('Complete your profile', err.message, [
      { text: 'Later', style: 'cancel' },
      { text: 'Complete profile', onPress: () => router.push('/complete-profile') },
    ]);
    return;
  }
  Alert.alert("That didn't work", errorMessage(err));
}

function shareJoinCode(teamName: string, code: string, eventTitle: string) {
  Alert.alert(`Team ${teamName} created`, `Your join code is ${code}. Share it with your teammates.`, [
    { text: 'Later', style: 'cancel' },
    {
      text: 'Share code',
      onPress: () =>
        Share.share({
          message: `Join my team ${teamName} for E-Summit ’27 ${eventTitle} with code ${code}`,
        }).catch(() => undefined),
    },
  ]);
}

function deadlineLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const { date, time } = istParts(d);
  return `${formatShortDate(date)}, ${time} IST`;
}

// ─── Team card (§5.5) ─────────────────────────────────────────────────────────

const TEAM_STATUS = {
  READY: { label: 'Ready', tone: 'success' },
  FORMING: { label: 'Forming', tone: 'accent' },
  DISQUALIFIED: { label: 'Disqualified', tone: 'danger' },
} as const;

function TeamCard({
  team,
  participation,
  busy,
  onLeave,
  onRemove,
}: {
  team: Team;
  participation: Participation;
  busy: boolean;
  onLeave: () => void;
  onRemove: (userId: string, name: string) => void;
}) {
  const locked = participation.teamsLocked;
  const needed = Math.max(0, participation.event.minTeamSize - team.members.length);
  const status = TEAM_STATUS[team.status];

  return (
    <Card>
      <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <Text style={styles.small}>Your team</Text>
          <Text style={styles.cardTitle}>{team.name}</Text>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>
      {team.status === 'FORMING' && needed > 0 ? (
        <Text style={styles.body}>
          Needs {needed} more member{needed === 1 ? '' : 's'}.
        </Text>
      ) : null}

      {!locked && team.joinCode ? (
        <View style={styles.codeBox}>
          <View>
            <Text style={styles.small}>Join code</Text>
            <Text style={styles.code} selectable accessibilityLabel={`Join code ${team.joinCode.split('').join(' ')}`}>
              {team.joinCode}
            </Text>
          </View>
          <Button
            label="Share"
            variant="outline"
            size="sm"
            onPress={() => shareJoinCode(team.name, team.joinCode!, participation.event.title)}
          />
        </View>
      ) : null}

      <View style={styles.members}>
        {team.members.map((m) => (
          <View key={m.userId} style={styles.member}>
            <View style={styles.flex}>
              <View style={styles.row}>
                <Text style={styles.memberName} numberOfLines={1}>
                  {m.name}
                </Text>
                {m.role === 'LEADER' ? <Crown size={14} color={colors.accent} strokeWidth={2} /> : null}
              </View>
              {m.school ? (
                <Text style={styles.small} numberOfLines={1}>
                  {m.school}
                </Text>
              ) : null}
            </View>
            {team.isLeader && !locked && m.role !== 'LEADER' ? (
              <Button
                label="Remove"
                variant="text"
                size="sm"
                disabled={busy}
                onPress={() => onRemove(m.userId, m.name)}
              />
            ) : null}
          </View>
        ))}
      </View>

      {!locked ? (
        <Button label="Leave team" variant="outline" onPress={onLeave} loading={busy} disabled={busy} />
      ) : (
        <Text style={styles.small}>The team is locked: members can no longer change.</Text>
      )}
    </Card>
  );
}

// ─── Rounds (§5.6), read-only ─────────────────────────────────────────────────

function RoundsTrack({ track }: { track: NonNullable<Participation['track']> }) {
  return (
    <Card>
      {/* Phases are never shown to users (1.13.0): only each round's dates. */}
      <Text style={styles.cardTitle}>Your rounds</Text>
      {track.rounds.map((r) => {
        const { text, icon: Icon, tone } = roundState(r);
        return (
          <View key={r.number} style={[styles.roundRow, r.state === 'LOCKED' && styles.dim]}>
            <Text style={styles.roundNumber}>{r.number}</Text>
            <View style={styles.flex}>
              <Text style={styles.roundName}>{r.name}</Text>
              <View style={styles.row}>
                {Icon ? <Icon size={14} color={tone} strokeWidth={2} /> : null}
                <Text style={[styles.small, styles.flex]}>{text}</Text>
              </View>
              {r.state === 'OPEN' && r.instructions ? <Text style={styles.small}>{r.instructions}</Text> : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

type TrackRound = NonNullable<Participation['track']>['rounds'][number];

function roundState(r: TrackRound): { text: string; icon?: LucideIcon; tone?: string } {
  const at = (iso?: string | null) => (iso ? deadlineLabel(iso) : null);
  switch (r.state) {
    case 'LOCKED':
      return { text: "Unlocks if you're shortlisted", icon: Lock, tone: colors.textMuted };
    case 'UPCOMING':
      return { text: r.opensAt ? `Opens ${at(r.opensAt)}` : 'Dates to be announced' };
    case 'OPEN':
      return {
        text: `Open${r.closesAt ? ` until ${at(r.closesAt)}` : ''}${r.canSubmit ? '. Submit on the website.' : ''}`,
        tone: colors.accent,
      };
    case 'SUBMITTED':
      return {
        text: `Submitted${r.submission?.submittedAt ? ` ${at(r.submission.submittedAt)}` : ''}${
          r.submission?.fileName ? ` · ${r.submission.fileName}` : ''
        }`,
        icon: CircleCheck,
        tone: colors.success,
      };
    case 'AWAITING_RESULT':
      return { text: 'Submitted. Results will be announced.' };
    case 'MISSED':
      return { text: 'Not submitted: the round closed', icon: CircleX, tone: colors.danger };
    case 'SHORTLISTED':
      return { text: 'Shortlisted for the next round', icon: CircleCheck, tone: colors.success };
    case 'NOT_SHORTLISTED':
      return { text: 'Not shortlisted this time. Thank you for taking part.' };
    case 'QUALIFIED':
      return { text: "You've reached the on-campus round", icon: CircleCheck, tone: colors.success };
  }
}

// ─── Small pieces ─────────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function DocumentRow({ doc }: { doc: EventDocument }) {
  const size = doc.sizeBytes ? `${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB` : null;
  return (
    <PressableScale
      onPress={() => {
        if (/^https?:\/\//i.test(doc.url)) Linking.openURL(doc.url).catch(() => undefined);
      }}
      accessibilityRole="link"
      accessibilityLabel={`Open ${doc.title}`}
      style={styles.docRow}
    >
      <FileText size={20} color={colors.accent} strokeWidth={2} />
      <View style={styles.flex}>
        <Text style={styles.memberName} numberOfLines={1}>
          {doc.title}
        </Text>
        {doc.fileName || size ? (
          <Text style={styles.small} numberOfLines={1}>
            {[doc.fileName, size].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
      <ExternalLink size={16} color={colors.textMuted} strokeWidth={2} />
    </PressableScale>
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
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={styles.glass}
    >
      <Icon
        size={20}
        color={active ? colors.accent : colors.text}
        fill={active ? colors.accent : colors.transparent}
        strokeWidth={2}
      />
    </PressableScale>
  );
}

function InfoCell({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.cellWrap}>
      <View style={[styles.cell, highlight && styles.cellHighlight]}>
        <Text style={[styles.cellLabel, highlight && styles.onAccent]}>{label}</Text>
        <Text style={[styles.cellValue, highlight && styles.onAccent]} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const GUTTER = spacing['3'];

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: screenPadding },
  missing: { alignItems: 'center', gap: spacing['4'] },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['3'] },
  dim: { opacity: 0.55 },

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
  bannerBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: screenPadding },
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
    minHeight: 80,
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

  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], marginTop: -spacing['3'] },
  noticeText: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.accent },

  // Cards
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
    gap: spacing['3'],
  },
  cardTitle: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.lg, color: colors.text },

  // Sections
  section: { gap: spacing['3'] },
  sectionTitle: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * lineHeight.normal,
    color: colors.textMuted,
  },
  small: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },

  // Team
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.card,
    padding: spacing['3'],
  },
  code: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], letterSpacing: 4, color: colors.text },
  members: { gap: spacing['2'] },
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], minHeight: minTouchTarget },
  memberName: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text, flexShrink: 1 },

  // Rounds
  roundRow: { flexDirection: 'row', gap: spacing['3'], alignItems: 'flex-start' },
  roundNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    overflow: 'hidden',
    backgroundColor: colors.secondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.sm,
    color: colors.text,
  },
  roundName: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text },

  // Documents
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
});

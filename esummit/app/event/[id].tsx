/**
 * Event page — /event/[slug] (mobile-app-guide.md §5.2–5.6, ui-redesign-v2-spec.md §5 "Event page")
 *   Banner: the poster blurred behind, the whole poster in front; glass back / share / bookmark.
 *   Title block (day line + title) overlapping the bottom of the banner, and while
 *     registration is open a "Register now" button that scrolls down to the registration
 *     card (app-update-1.20 §10.2; it doesn't register by itself).
 *   Info list: time, venue (+ Directions when the venue is a campus place), team size / who, seats.
 *   Registration card — every state of the action area renders inside it, picked by §5.3
 *   (first match wins) from GET /events/{slug}/participation:
 *     Influencer Summit box → signed out → profile incomplete → not eligible →
 *     registers on another page (1.20.0: closed, or "Register" opening registrationUrl) →
 *     team card → registered alone → closed → Register / Create team / Join with code
 *   Submission card (SubmissionCard): the current round's PPT/PDF upload or Drive link, or the
 *     event's single submission, like the website (§5.3, §5.4). Events with rounds have
 *     requiresSubmission: false, so the round decides, not that flag.
 *   About (formatted description), your rounds, documents (open in the browser), rounds.
 * Every action calls the real endpoint, shows the server's message on failure,
 * and reloads participation + event lists afterwards.
 * No sticky bottom dock: the page scrolls.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowDown,
  ArrowLeft,
  Bookmark,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  MapPin,
  Navigation,
  Share2,
  Ticket,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { api } from '../../src/api/client';
import { eventShareMessage } from '../../src/features/events/shareEvent';
import { SubmissionCard } from '../../src/features/submissions/SubmissionCard';
import { EventQuestions } from '../../src/features/events/EventQuestions';
import { InfluencerBox } from '../../src/features/influencer/InfluencerBox';
import { submissionSlot, visibleRounds } from '../../src/features/submissions/submissionModel';
import {
  ErrorState,
  Glass,
  IconButton,
  KeyboardScrollView,
  LivePing,
  PressableScale,
  SectionHeader,
  Skeleton,
  SoftButton,
  TactileButton,
} from '../../src/components';
import { useEventQuery, useInvalidateEvent, useLocationsQuery, useParticipationQuery } from '../../src/data/queries';
import { EntrySheet, type EntryKind, type EntryValues } from '../../src/features/events/EntrySheet';
import { FormattedText } from '../../src/features/events/FormattedText';
import {
  dayLine,
  eligibilityLabel,
  istParts,
  teamSizeLabel,
  timeRange,
  weekdayShortDate,
  type AppEvent,
} from '../../src/features/events/model';
import { directionsUrl } from '../../src/features/map/VenueCard';
import { AppApiError, errorMessage } from '../../src/lib/errors';
import { formatShortDate } from '../../src/lib/format';
import type { EventDocument, Participation, Team } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectIsBookmarked, useBookmarkStore } from '../../src/store/bookmarkStore';
import {
  colors,
  fontFamily,
  iconStroke,
  minTouchTarget,
  placeholderTone,
  radius,
  registrationCard,
  screenPadding,
  spacing,
  typography,
} from '../../src/theme';

const BANNER_HEIGHT = 250;
const POSTER_H = 200;
const POSTER_W = POSTER_H * (4 / 5);

export default function EventDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const slug = decodeURIComponent(id ?? '');
  const insets = useSafeAreaInsets();

  const eventQuery = useEventQuery(slug);
  const partQuery = useParticipationQuery(slug);
  const { data: places } = useLocationsQuery();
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

  // "Register now" scrolls to the registration card: its y = the content block's y + its own.
  const scrollRef = useRef<ScrollView>(null);
  const contentY = useRef(0);
  const actionY = useRef(0);
  const scrollToRegistration = () =>
    scrollRef.current?.scrollTo({ y: Math.max(0, contentY.current + actionY.current - insets.top - spacing['4']), animated: true });

  if (eventQuery.isPending) {
    return (
      <View style={styles.safe} accessibilityLabel="Loading event" accessibilityState={{ busy: true }}>
        <Skeleton height={BANNER_HEIGHT + insets.top} borderRadius={0} />
        <View style={styles.loadingText}>
          <Skeleton width="45%" height={13} />
          <Skeleton width="80%" height={30} />
          <Skeleton width="100%" height={150} borderRadius={radius.list} style={styles.loadingBlock} />
        </View>
      </View>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    const notFound = eventQuery.error instanceof AppApiError && eventQuery.error.statusCode === 404;
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        {notFound ? (
          <View style={styles.missing}>
            <Text maxFontSizeMultiplier={1.3} style={styles.missingTitle}>Event not found</Text>
            <Text style={styles.body}>It may have been removed or renamed.</Text>
            <TactileButton label="Back to events" onPress={goBack} />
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

  // Details + the event's page on the website, so whoever gets it can open the event.
  const share = () => {
    Share.share({ title: event.name, message: eventShareMessage(event) }).catch(() => undefined);
  };

  const who = eligibilityLabel(event.eligibleProfessions);
  const teamsAllowed = event.registrationMode !== 'INDIVIDUAL_ONLY';
  const rounds = partQuery.data?.event.rounds ?? [];
  const poster = event.image ?? event.bannerImage;
  const showSeats = !teamsAllowed && event.seatsLeft !== null && event.capacity !== null;
  // The venue is free text; Directions shows only when it names a campus place.
  const place = places?.find((p) => p.name.trim().toLowerCase() === event.venue.trim().toLowerCase());

  return (
    <View style={styles.safe}>
      <KeyboardScrollView
        innerRef={scrollRef}
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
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
        {/* ── Banner ─────────────────────────────────────────── */}
        <View style={[styles.banner, { height: BANNER_HEIGHT + insets.top }]}>
          {poster ? (
            <Image source={{ uri: poster }} style={[StyleSheet.absoluteFill, styles.blurred]} resizeMode="cover" blurRadius={36} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: placeholderTone(event.slug) }]} />
          )}
          {poster ? (
            <View style={[styles.posterShadow, { top: insets.top + spacing['4'] }]}>
              <View style={styles.posterFrame}>
                <Image source={{ uri: poster }} style={StyleSheet.absoluteFill} resizeMode="contain" />
              </View>
            </View>
          ) : null}
          <LinearGradient
            colors={[colors.transparent, colors.background]}
            locations={[0.5, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <View style={[styles.bannerBar, { paddingTop: insets.top + spacing['2'] }]}>
            <IconButton icon={ArrowLeft} variant="glass" onPress={goBack} accessibilityLabel="Go back" />
            <View style={styles.bannerActions}>
              <IconButton icon={Share2} variant="glass" onPress={share} accessibilityLabel="Share event" />
              <BookmarkButton saved={bookmarked} onToggle={() => toggleBookmark(event.slug)} />
            </View>
          </View>
        </View>

        {/* ── Title ──────────────────────────────────────────── */}
        <View style={styles.titleBlock}>
          <Text style={styles.dayLine}>{dayLine(event)}</Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header" numberOfLines={3}>
            {event.name}
          </Text>
          {(partQuery.data?.event.registrationOpen ?? event.registrationOpen) ? (
            <SoftButton
              label="Register now"
              icon={ArrowDown}
              onPress={scrollToRegistration}
              accessibilityLabel="Register now: go to registration"
              style={styles.registerNow}
            />
          ) : null}
        </View>

        <View style={styles.content} onLayout={(e) => (contentY.current = e.nativeEvent.layout.y)}>
          {/* ── Info list ────────────────────────────────────── */}
          <View style={styles.list}>
            <InfoRow
              icon={Clock}
              main={event.dateTba ? 'Time to be announced' : timeRange(event)}
              sub={event.istDate && !event.dateTba ? `${weekdayShortDate(event.istDate)}, IST` : 'Date to be announced'}
            />
            <InfoRow
              icon={MapPin}
              main={event.venue}
              sub={place?.description ?? null}
              right={
                place ? (
                  <SoftButton
                    label="Directions"
                    icon={Navigation}
                    onPress={() => Linking.openURL(directionsUrl(place)).catch(() => undefined)}
                    accessibilityLabel={`Directions to ${event.venue}`}
                  />
                ) : null
              }
            />
            <InfoRow icon={teamsAllowed ? Users : User} main={teamSizeLabel(event)} sub={who} last={!showSeats} />
            {showSeats ? (
              <InfoRow icon={Ticket} main={`${event.seatsLeft} of ${event.capacity} seats left`} sub={null} last />
            ) : null}
          </View>

          {/* ── Registration card (§5.3) ─────────────────────── */}
          <View onLayout={(e) => (actionY.current = e.nativeEvent.layout.y)}>
            <ActionArea event={event} query={partQuery} />
          </View>

          {/* ── About ────────────────────────────────────────── */}
          {event.description.trim() ? (
            <View>
              <SectionHeader title="About" />
              <FormattedText text={event.description} />
            </View>
          ) : null}

          {/* ── Documents ────────────────────────────────────── */}
          {documents.length > 0 ? (
            <View>
              <SectionHeader title="Documents" />
              <View style={styles.list}>
                {documents.map((d, i) => (
                  <DocumentRow key={d.id} doc={d} last={i === documents.length - 1} />
                ))}
              </View>
            </View>
          ) : null}

          {/* ── Rounds overview ──────────────────────────────── */}
          {rounds.length > 0 && !partQuery.data?.track ? (
            <View>
              <SectionHeader title="Rounds" />
              <View style={styles.list}>
                {rounds.map((r, i) => (
                  <View key={r.number} style={styles.listRow}>
                    {i < rounds.length - 1 ? <Inset left={NUMBER_INSET} /> : null}
                    <Text style={styles.roundNumber}>{r.number}</Text>
                    <View style={styles.flex}>
                      <Text style={styles.rowMain}>{r.name}</Text>
                      <Text style={styles.rowSub}>
                        {r.submissionKind === 'FILE'
                          ? 'Upload a file'
                          : r.submissionKind === 'LINK'
                            ? 'Share a link'
                            : 'No submission'}
                        {r.isOnCampus ? ', on campus' : ''}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </KeyboardScrollView>
    </View>
  );
}

// ─── Action area ──────────────────────────────────────────────────────────────
// The §5.3 order, API calls, messages and reloads are unchanged; each state now
// draws a status line, an optional detail and its buttons inside RegistrationCard.

function ActionArea({
  event,
  query,
}: {
  event: AppEvent;
  query: ReturnType<typeof useParticipationQuery>;
}) {
  const invalidate = useInvalidateEvent();
  const [sheet, setSheet] = useState<EntryKind | null>(null);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!query.data?.questions) setQuestionsOpen(false); }, [query.data?.questions]);

  if (query.isPending) {
    return (
      <RegistrationCard>
        <ActivityIndicator color={colors.accentText} />
      </RegistrationCard>
    );
  }
  if (query.isError || !query.data) {
    return (
      <RegistrationCard status={<StatusLine text="Couldn't load your registration" color={colors.danger} />}>
        <Text style={styles.cardDanger}>{errorMessage(query.error, "Couldn't load your registration status.")}</Text>
        <SoftButton label="Try again" onPress={() => void query.refetch()} style={styles.selfStart} />
      </RegistrationCard>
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

  const seats =
    p.event.registrationMode === 'INDIVIDUAL_ONLY' && event.seatsLeft !== null && event.capacity !== null
      ? `${event.seatsLeft} of ${event.capacity} seats left`
      : null;

  let status: React.ReactNode;
  let detail: string | null = null;
  let body: React.ReactNode;

  if (event.feature === 'INFLUENCER_SUMMIT' && (p.influencerSummit != null || !p.signedIn)) {
    status = <StatusLine text="Influencer Summit" color={colors.accent} />;
    body = (
      <InfluencerBox
        slug={slug}
        box={p.influencerSummit ?? { status: 'NONE', categories: [], vote: null }}
        signedIn={p.signedIn}
        onboarded={p.onboardingCompleted !== false}
        registrationOpen={p.event.registrationOpen}
        reload={reload}
      />
    );
  } else if (!p.signedIn) {
    status = <StatusLine text="Log in to register" color={colors.text} />;
    body = (
      <>
        <Text style={styles.body}>Use the same account as the E-Summit website.</Text>
        <TactileButton
          label="Log in"
          size="lg"
          fullWidth
          onPress={() => router.push({ pathname: '/(auth)/login', params: { next: `/event/${slug}` } })}
        />
      </>
    );
  } else if (p.onboardingCompleted === false) {
    status = <StatusLine text="Complete your profile to register" color={colors.text} />;
    body = (
      <>
        <Text style={styles.body}>It takes a minute, and you only do it once.</Text>
        <TactileButton label="Complete profile" size="lg" fullWidth onPress={() => router.push('/complete-profile')} />
      </>
    );
  } else if (p.eligible === false) {
    status = (
      <StatusLine
        text={eligibilityLabel(event.eligibleProfessions) ?? "You can't register for this event"}
        color={colors.textSecondary}
      />
    );
    body = <Text style={styles.body}>Your profile doesn't match who this event is for.</Text>;
  } else if (p.event.registersElsewhere) {
    // 1.20.0: registration happens on another page. Nothing is recorded here, so never
    // "You're registered", no team buttons, no Cancel. Never hard-coded: the flag decides.
    const url = p.event.registrationUrl;
    if (!p.event.registrationOpen) {
      status = <StatusLine text="Registration closed" color={colors.textSecondary} />;
    } else {
      status = <StatusLine live text="Registration is open" color={colors.success} />;
      body = (
        <>
          <Text style={styles.body}>Registration for this event happens on another page.</Text>
          {url ? (
            <TactileButton
              label="Register"
              size="lg"
              fullWidth
              onPress={() => void Linking.openURL(url).catch(() => undefined)}
              accessibilityLabel="Register on another page (opens your browser)"
              rightIcon={<ExternalLink size={18} color={colors.text} strokeWidth={iconStroke} />}
            />
          ) : null}
        </>
      );
    }
  } else if (p.team) {
    status = <StatusLine icon={Users} text="Your team" color={colors.accent} />;
    detail = TEAM_STATUS[p.team.status].label;
    body = (
      <TeamDetails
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
    status = <StatusLine icon={Check} text="You're registered" color={colors.accent} />;
    body = (
      <>
        {p.startup ? (
          <Text style={styles.body}>
            {p.startup.startupName}, {p.startup.companyName}
          </Text>
        ) : null}
        {p.event.registrationOpen ? (
          <DangerTextButton label="Cancel registration" onPress={cancel} disabled={busy} />
        ) : null}
      </>
    );
  } else if (!p.event.registrationOpen) {
    status = <StatusLine text="Registration closed" color={colors.textSecondary} />;
    body = event.dateTba ? <Text style={styles.body}>Check back when the date is announced.</Text> : null;
  } else {
    const mode = p.event.registrationMode;
    status = <StatusLine live text="Registration is open" color={colors.success} />;
    detail = seats;
    const size =
      p.event.minTeamSize === p.event.maxTeamSize
        ? `${p.event.maxTeamSize}`
        : `${p.event.minTeamSize} to ${p.event.maxTeamSize}`;
    body = (
      <>
        {mode !== 'INDIVIDUAL_ONLY' ? (
          <Text style={styles.body}>
            Teams of {size}. Create a team and share its code, or join a friend's team with their code.
          </Text>
        ) : null}
        {mode === 'INDIVIDUAL_ONLY' ? (
          <TactileButton label="Register" size="lg" fullWidth onPress={register} loading={busy} disabled={busy} />
        ) : (
          <>
            <TactileButton
              label="Create a team"
              size="lg"
              fullWidth
              onPress={() => setSheet('create')}
              disabled={busy}
            />
            <View style={styles.halves}>
              <SoftButton
                label="Join with code"
                icon={KeyRound}
                onPress={() => setSheet('join')}
                disabled={busy}
                style={styles.half}
              />
              {mode === 'INDIVIDUAL_OR_TEAM' ? (
                <SoftButton label="Register alone" icon={User} onPress={register} disabled={busy} style={styles.half} />
              ) : null}
            </View>
          </>
        )}
      </>
    );
  }

  // The current round's upload / link (or the event's single submission), like the website.
  const slot = p.event.registersElsewhere ? null : submissionSlot(p);

  return (
    <>
      <RegistrationCard status={status} detail={detail}>
        {body}
      </RegistrationCard>
      {p.questions && (p.registered || p.team) ? <View style={styles.questionsCard}>
        <Text style={styles.body}>{p.questions.items.filter((item) => item.answer && (item.answer.text?.trim() || item.answer.options.length)).length} of {p.questions.items.length} answered</Text>
        <SoftButton
          label={p.questions.canAnswer ? p.questions.complete ? 'Review answers' : p.questions.items.some((item) => item.answer) ? 'Continue answers' : 'Answer questions' : 'View team answers'}
          onPress={() => setQuestionsOpen(true)}
          style={styles.selfStart}
        />
      </View> : null}
      {slot ? <SubmissionCard slug={slug} slot={slot} onSubmitted={reload} onQuestionsRequired={async () => { await query.refetch(); setQuestionsOpen(true); }} /> : null}
      {p.track && (p.registered || p.team) ? <RoundsTrack track={p.track} /> : null}
      {p.questions ? <EventQuestions
        visible={questionsOpen}
        slug={slug}
        questions={p.questions}
        onClose={() => setQuestionsOpen(false)}
        onSaved={reload}
        onRefresh={() => query.refetch()}
      /> : null}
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

// ─── Registration card ────────────────────────────────────────────────────────

function RegistrationCard({
  status,
  detail,
  children,
}: {
  status?: React.ReactNode;
  detail?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <LinearGradient colors={registrationCard.gradient} style={styles.regCard}>
      {status || detail ? (
        <View style={styles.regTop}>
          <View style={styles.flex}>{status}</View>
          {detail ? <Text style={styles.regDetail}>{detail}</Text> : null}
        </View>
      ) : null}
      {children}
    </LinearGradient>
  );
}

function StatusLine({ text, color, icon: Icon, live = false }: { text: string; color: string; icon?: LucideIcon; live?: boolean }) {
  return (
    <View style={styles.statusLine}>
      {live ? <LivePing /> : Icon ? <Icon size={18} color={color} strokeWidth={iconStroke} /> : null}
      <Text style={[styles.statusText, { color }]} accessibilityRole="header">
        {text}
      </Text>
    </View>
  );
}

function DangerTextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && styles.dim]}
    >
      <Text style={styles.dangerText}>{label}</Text>
    </Pressable>
  );
}

// ─── Team (§5.5), inside the registration card ────────────────────────────────

const TEAM_STATUS = {
  READY: { label: 'Ready' },
  FORMING: { label: 'Forming' },
  DISQUALIFIED: { label: 'Disqualified' },
} as const;

function TeamDetails({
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

  return (
    <>
      <View>
        <Text style={styles.teamName}>{team.name}</Text>
        {team.status === 'FORMING' && needed > 0 ? (
          <Text style={styles.body}>
            Needs {needed} more member{needed === 1 ? '' : 's'}.
          </Text>
        ) : null}
      </View>

      {!locked && team.joinCode ? (
        <View style={styles.codeBox}>
          <View style={styles.flex}>
            <Text style={styles.rowSub}>Join code</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.code} selectable accessibilityLabel={`Join code ${team.joinCode.split('').join(' ')}`}>
              {team.joinCode}
            </Text>
          </View>
          <SoftButton
            label="Share"
            icon={Share2}
            onPress={() => shareJoinCode(team.name, team.joinCode!, participation.event.title)}
            accessibilityLabel="Share join code"
          />
        </View>
      ) : null}

      <View>
        {team.members.map((m, i) => (
          <View key={m.userId} style={[styles.member, i < team.members.length - 1 && styles.memberDivided]}>
            <View style={styles.flex}>
              <View style={styles.row}>
                <Text style={styles.rowMain} numberOfLines={1}>
                  {m.name}
                </Text>
                {m.role === 'LEADER' ? (
                  <Crown size={14} color={colors.accent} strokeWidth={iconStroke} accessibilityLabel="Team leader" />
                ) : null}
              </View>
              {m.school ? (
                <Text style={styles.rowSub} numberOfLines={1}>
                  {m.school}
                </Text>
              ) : null}
            </View>
            {team.isLeader && !locked && m.role !== 'LEADER' ? (
              <DangerTextButton label="Remove" disabled={busy} onPress={() => onRemove(m.userId, m.name)} />
            ) : null}
          </View>
        ))}
      </View>

      {!locked ? (
        <DangerTextButton label="Leave team" onPress={onLeave} disabled={busy} />
      ) : (
        <Text style={styles.rowSub}>The team is locked: members can no longer change.</Text>
      )}
    </>
  );
}

// ─── Rounds (§5.6), read-only ─────────────────────────────────────────────────

function RoundsTrack({ track }: { track: NonNullable<Participation['track']> }) {
  return (
    <View>
      {/* Phases are never shown to users (1.13.0): only each round's dates. */}
      <SectionHeader title="Your rounds" />
      <View style={styles.list}>
        {visibleRounds(track.rounds).map((r, i, shown) => {
          const { text, icon: Icon, tone } = roundState(r);
          return (
            <View
              key={r.number}
              style={[styles.listRow, r.state === 'LOCKED' && styles.dim]}
            >
              {i < shown.length - 1 ? <Inset left={NUMBER_INSET} /> : null}
              <Text style={styles.roundNumber}>{r.number}</Text>
              <View style={styles.flex}>
                <Text style={styles.rowMain}>{r.name}</Text>
                <View style={styles.row}>
                  {Icon ? <Icon size={14} color={tone} strokeWidth={iconStroke} /> : null}
                  <Text style={[styles.rowSub, styles.flex]}>{text}</Text>
                </View>
                {r.state === 'OPEN' && r.instructions ? <Text style={styles.rowSub}>{r.instructions}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

type TrackRound = NonNullable<Participation['track']>['rounds'][number];

function roundState(r: TrackRound): { text: string; icon?: LucideIcon; tone?: string } {
  const at = (iso?: string | null) => (iso ? deadlineLabel(iso) : null);
  switch (r.state) {
    case 'LOCKED':
      return { text: "Unlocks if you're shortlisted", icon: Lock, tone: colors.textTertiary };
    case 'UPCOMING':
      return { text: r.opensAt ? `Opens ${at(r.opensAt)}` : 'Dates to be announced' };
    case 'OPEN':
      return {
        text: `Open${r.closesAt ? ` until ${at(r.closesAt)}` : ''}${r.submissionKind !== 'NONE' ? '. Submit above.' : ''}`,
        tone: colors.accent,
      };
    case 'SUBMITTED':
      return {
        text: `Submitted${r.submission?.submittedAt ? ` ${at(r.submission.submittedAt)}` : ''}${
          r.submission?.fileName ? `, ${r.submission.fileName}` : ''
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

function InfoRow({
  icon: Icon,
  main,
  sub,
  right,
  last = false,
}: {
  icon: LucideIcon;
  main: string;
  sub: string | null;
  right?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <View style={styles.listRow} accessible accessibilityLabel={[main, sub].filter(Boolean).join(', ')}>
      {!last ? <Inset left={ICON_INSET} /> : null}
      <Icon size={20} color={colors.accent} strokeWidth={iconStroke} />
      <View style={styles.flex}>
        <Text style={styles.rowMain}>{main}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Row padding + icon + gap: dividers start under the text column. */
const ICON_INSET = 16 + 20 + 14;
const NUMBER_INSET = 16 + 28 + 14;

/** 1px divider at the bottom of a list row, inset from the left. */
function Inset({ left }: { left: number }) {
  return <View pointerEvents="none" style={[styles.inset, { left }]} />;
}

function DocumentRow({ doc, last }: { doc: EventDocument; last: boolean }) {
  const size = doc.sizeBytes ? `${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB` : null;
  return (
    <PressableScale
      onPress={() => {
        if (/^https?:\/\//i.test(doc.url)) Linking.openURL(doc.url).catch(() => undefined);
      }}
      accessibilityRole="link"
      accessibilityLabel={`Open ${doc.title}`}
      style={styles.listRow}
    >
      {!last ? <Inset left={ICON_INSET} /> : null}
      <FileText size={20} color={colors.accent} strokeWidth={iconStroke} />
      <View style={styles.flex}>
        <Text style={styles.rowMain} numberOfLines={1}>
          {doc.title}
        </Text>
        {doc.fileName || size ? (
          <Text style={styles.rowSub} numberOfLines={1}>
            {[doc.fileName, size].filter(Boolean).join(', ')}
          </Text>
        ) : null}
      </View>
      <ExternalLink size={16} color={colors.chevron} strokeWidth={iconStroke} />
    </PressableScale>
  );
}

/** Glass bookmark: fills lavender when saved and pops (0.6 → 1 with overshoot) with a light haptic. */
function BookmarkButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <PressableScale
      onPress={() => {
        if (!saved && !reduceMotion) {
          scale.value = 0.6;
          scale.value = withSpring(1, { damping: 7, stiffness: 260 });
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onToggle();
      }}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved events' : 'Save event'}
      accessibilityState={{ selected: saved }}
    >
      <Glass radius={minTouchTarget / 2} style={styles.roundGlass}>
        <Animated.View style={popStyle}>
          <Bookmark
            size={20}
            color={saved ? colors.accent : colors.text}
            fill={saved ? colors.accent : colors.transparent}
            strokeWidth={iconStroke}
          />
        </Animated.View>
      </Glass>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  questionsCard: { padding: spacing['4'], borderRadius: radius.list, backgroundColor: colors.surface, gap: spacing['2'] },
  safe: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: screenPadding },
  missing: { alignItems: 'center', gap: spacing['4'] },
  missingTitle: { ...typography.sectionTitle, color: colors.text },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  dim: { opacity: 0.55 },
  selfStart: { alignSelf: 'flex-start' },

  loadingText: { paddingHorizontal: screenPadding, gap: spacing['3'], marginTop: -spacing['4'] },
  loadingBlock: { marginTop: spacing['4'] },

  // Banner
  banner: { overflow: 'hidden' },
  blurred: { opacity: 0.6 },
  posterShadow: {
    position: 'absolute',
    alignSelf: 'center',
    width: POSTER_W,
    height: POSTER_H,
    borderRadius: 16,
    shadowColor: colors.background,
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  posterFrame: { flex: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  bannerBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: screenPadding },
  bannerActions: { flexDirection: 'row', gap: spacing['2'] },
  roundGlass: { width: minTouchTarget, height: minTouchTarget, alignItems: 'center', justifyContent: 'center' },

  // Title
  titleBlock: { marginTop: -26, paddingHorizontal: screenPadding, gap: 6 },
  registerNow: { alignSelf: 'flex-start', marginTop: spacing['2'] },
  dayLine: { fontFamily: fontFamily.bodySemiBold, fontSize: 13.5, color: colors.accentText },
  title: { ...typography.eventTitle, color: colors.text },

  content: { paddingHorizontal: screenPadding, paddingTop: spacing['5'], gap: spacing['5'] },

  // Surface lists (info, documents, rounds)
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: spacing['3'],
    paddingHorizontal: spacing['4'],
  },
  inset: { position: 'absolute', right: 0, bottom: 0, height: 1, backgroundColor: colors.divider },
  rowMain: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text, flexShrink: 1 },
  rowSub: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  roundNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    fontFamily: fontFamily.displayBold,
    fontSize: 15,
    color: colors.text,
  },

  // Registration card
  regCard: {
    borderRadius: 22,
    padding: 18,
    gap: spacing['4'],
    borderWidth: 1,
    borderColor: registrationCard.ring,
  },
  regTop: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  regDetail: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  statusText: { flexShrink: 1, fontFamily: fontFamily.bodyBold, fontSize: 15 },
  body: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  cardDanger: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.danger },
  // Side by side when there's room; stacked on narrow phones (each needs about 150).
  halves: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['3'] },
  half: { flexGrow: 1, flexBasis: 150 },
  textButton: { minHeight: minTouchTarget, justifyContent: 'center', alignSelf: 'center' },
  dangerText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.danger },
  linkText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
  cardFooter: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: spacing['4'], gap: spacing['2'] },
  footerTitle: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.text },

  // Team
  teamName: { fontFamily: fontFamily.displayBold, fontSize: 24, lineHeight: 26, color: colors.text },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.inkVeil,
    borderRadius: radius.tile,
    padding: spacing['3'],
  },
  // Letter spacing here is for reading a code aloud, not a label style.
  code: { fontFamily: fontFamily.display, fontSize: 28, lineHeight: 30, letterSpacing: 3, color: colors.text },
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], minHeight: minTouchTarget },
  memberDivided: { borderBottomWidth: 1, borderBottomColor: colors.divider },
});

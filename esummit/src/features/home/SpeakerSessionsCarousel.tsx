/**
 * Home "Speakers & panelists", under Flagship events: one big card at a time, sliding on its own
 * in an endless loop. With 6 cards, the 7th is card 1 again, then card 2, and so on, forever,
 * in both directions. It never rewinds.
 *
 * How the loop works: there is no list with an end. Slot number i (any whole number, also
 * negative) shows card i mod n, and the row is simply moved to slot i. Only the slot on screen
 * and its two neighbours are drawn.
 *
 * Built from Speaker Session events (category SPEAKER_SESSION), in the organisers' order:
 *   - SPEAKER   → the speaker's photo fills the card.
 *   - PANELISTS → the event image (all panelists in one picture) fills the card.
 *   - untagged  → like a speaker card, with no tag (never defaulted to Speaker).
 *
 * A person can take over at any time:
 *   - holding it stops it where it is;
 *   - swiping moves it by hand, one card at a time;
 *   - after letting go it waits a moment, then carries on from where they left it.
 * With "Reduce motion" on, it never moves on its own.
 *
 * Where the cards come from, first match wins (all live from the website, nothing hard-coded):
 *   1. Speaker Session events (above).
 *   2. Else this year's speakers from GET /speakers (isPast false), one card each.
 *   3. Else blank "to be announced" cards in the same layout (a panel card, then speaker cards),
 *      so the section is ready; they are replaced by 1 or 2 as soon as the website has them.
 * Past speakers are never shown here (they have their own row further down Home).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Mic, User, Users } from 'lucide-react-native';
import { Glass, PressableScale } from '../../components';
import { useEventsQuery, useSpeakersQuery } from '../../data/queries';
import type { Person } from '../../lib/schemas';
import { PersonSheet, personRole } from '../people/PersonViews';
import { eventGroup } from '../events/groups';
import { type AppEvent, timeRange, weekdayShortDate } from '../events/model';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../theme';

const SLIDE_MS = 4000;
/** After a hold or swipe, wait this long before moving on our own again. */
const RESUME_AFTER_MS = 4000;
/** How long one slide takes. */
const MOVE_MS = 450;
/** Blank cards shown until the website has speakers: one panel of this many, then this many speakers. */
const BLANK_PANELISTS = 4;
const BLANK_SPEAKERS = 5;

type Card =
  | { key: string; type: 'event'; event: AppEvent }
  | { key: string; type: 'person'; person: Person }
  | { key: string; type: 'panel'; people: Person[] }
  | { key: string; type: 'blankSpeaker' }
  | { key: string; type: 'blankPanel' };

function sessionTag(event: AppEvent): string | null {
  if (event.speakerSessionType === 'PANELISTS') return 'Panelists';
  if (event.speakerSessionType === 'SPEAKER') return 'Speaker';
  return null;
}

/** A photo that fills its box; a soft placeholder when there is none or it fails to load. */
function Fill({ uri, panel }: { uri: string | null; panel?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  if (uri && !failed) {
    return <Image source={{ uri }} style={styles.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />;
  }
  return <LinearGradient colors={[colors.surfaceRaised, colors.stage]} style={[styles.fill, styles.placeholder]}>
    {panel ?
      <Users size={64} color={colors.accent} strokeWidth={iconStroke} style={styles.placeholderIcon} /> :
      <Mic size={64} color={colors.accent} strokeWidth={iconStroke} style={styles.placeholderIcon} />}
  </LinearGradient>;
}

/** Name, role and tag over the bottom of the card, on a dark fade so they stay readable. */
function Caption({ tag, title, lines }: { tag: string | null; title: string; lines: string[] }) {
  return <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.9)']} locations={[0, 0.35, 1]} style={styles.caption} pointerEvents="none">
    {tag ? <Glass radius={radius.chip} style={styles.tag}><Text style={styles.tagText}>{tag}</Text></Glass> : null}
    <Text style={styles.title} numberOfLines={2}>{title}</Text>
    {lines.filter(Boolean).map((line) => <Text key={line} style={styles.meta} numberOfLines={2}>{line}</Text>)}
  </LinearGradient>;
}

function EventCard({ event, size }: { event: AppEvent; size: number }) {
  const tag = sessionTag(event);
  const panel = event.speakerSessionType === 'PANELISTS';
  const date = event.istDate ? weekdayShortDate(event.istDate) : 'Date to be announced';
  return <PressableScale
    accessibilityRole="button"
    accessibilityLabel={`${tag ? `${tag}: ` : ''}${event.name}, ${date}, ${timeRange(event)}. Explore session`}
    onPress={() => router.push(`/event/${encodeURIComponent(event.slug)}`)}
    style={[styles.card, { width: size, height: size }]}
  >
    <Fill uri={panel ? event.bannerImage || event.image : event.image || event.bannerImage} panel={panel} />
    <Caption tag={tag} title={event.name} lines={[`${date}, ${timeRange(event)}`, event.venue]} />
  </PressableScale>;
}

function PersonCard({ person, size, onOpen }: { person: Person; size: number; onOpen: (p: Person) => void }) {
  const role = personRole(person);
  return <PressableScale
    accessibilityRole="button"
    accessibilityLabel={`Speaker: ${person.name}${role ? `, ${role}` : ''}. Show details`}
    onPress={() => onOpen(person)}
    style={[styles.card, { width: size, height: size }]}
  >
    <Fill uri={person.photoUrl} />
    <Caption tag="Speaker" title={person.name} lines={[role ?? '', person.talkTitle ?? '']} />
  </PressableScale>;
}

/** All panelists in one card: their photos in a grid, each tappable for that person's details. */
function PanelCard({ people, size, onOpen }: { people: Person[]; size: number; onOpen: (p: Person) => void }) {
  const cols = people.length <= 2 ? people.length : 2;
  const rows = Math.ceil(people.length / cols);
  const inner = size - 2; // inside the 1px border
  const cellW = (inner - (cols - 1) * 2) / cols;
  const cellH = (inner - (rows - 1) * 2) / rows;
  return <View style={[styles.card, { width: size, height: size }]}>
    <View style={styles.grid}>
      {people.map((person) => <PressableScale
        key={person.id}
        accessibilityRole="button"
        accessibilityLabel={`Panelist: ${person.name}. Show details`}
        onPress={() => onOpen(person)}
        style={[styles.cell, { width: cellW, height: cellH }]}
      >
        <Fill uri={person.photoUrl} />
      </PressableScale>)}
    </View>
    <Caption tag="Panelists" title="Panel discussion" lines={[people.map((p) => p.name).join(' · ')]} />
  </View>;
}

/** Blank speaker card: no photo yet. */
function BlankSpeakerCard({ size }: { size: number }) {
  return <View style={[styles.card, { width: size, height: size }]} accessibilityLabel="Speaker to be announced">
    <Fill uri={null} />
    <Caption tag="Speaker" title="To be announced" lines={['Speakers will appear here soon']} />
  </View>;
}

/** Blank panel card: empty photo slots for the panelists. */
function BlankPanelCard({ size }: { size: number }) {
  const inner = size - 2;
  const cell = (inner - 2) / 2;
  return <View style={[styles.card, { width: size, height: size }]} accessibilityLabel="Panelists to be announced">
    <View style={styles.grid}>
      {Array.from({ length: BLANK_PANELISTS }, (_, i) => <View key={i} style={[styles.cell, { width: cell, height: cell }]}>
        <LinearGradient colors={[colors.surfaceRaised, colors.stage]} style={[styles.fill, styles.placeholder]}>
          <User size={44} color={colors.accent} strokeWidth={iconStroke} style={styles.placeholderIcon} />
        </LinearGradient>
      </View>)}
    </View>
    <Caption tag="Panelists" title="To be announced" lines={['Panelists will appear here soon']} />
  </View>;
}

export function SpeakerSessionsCarousel(): React.JSX.Element | null {
  const { data: events } = useEventsQuery();
  const { data: speakers } = useSpeakersQuery();
  const { width: screenWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState<Person | null>(null);

  /** One big square card per screen width. */
  const size = Math.round(Math.min(screenWidth - screenPadding * 2, 460));

  const sessions = useMemo(() => (events ?? []).filter((e) => eventGroup(e) === 'speaker'), [events]);
  const thisYear = useMemo(() => (speakers ?? []).filter((p) => !p.isPast), [speakers]);
  const fromSessions = sessions.length > 0;
  const cards = useMemo<Card[]>(() => {
    if (sessions.length) return sessions.map((event) => ({ key: event.id, type: 'event', event }));
    if (thisYear.length) return thisYear.map((person) => ({ key: person.id, type: 'person', person }));
    return [
      { key: 'blank-panel', type: 'blankPanel' },
      ...Array.from({ length: BLANK_SPEAKERS }, (_, i): Card => ({ key: `blank-${i}`, type: 'blankSpeaker' })),
    ];
  }, [sessions, thisYear]);

  const n = cards.length;
  const loop = n > 1;
  const mod = (i: number) => ((i % n) + n) % n;

  /** Position in slots (slot i is centred when pos = i). Never wraps: it just keeps counting. */
  const pos = useRef(new Animated.Value(0)).current;
  const current = useRef(0);
  const [center, setCenter] = useState(0);
  const touching = useRef(false);
  const pausedUntil = useRef(0);
  const dragFrom = useRef(0);

  const goTo = (slot: number) => {
    current.current = slot;
    setCenter(slot);
    Animated.timing(pos, { toValue: slot, duration: MOVE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  // New cards: back to the first one.
  useEffect(() => {
    pos.stopAnimation();
    pos.setValue(0);
    current.current = 0;
    setCenter(0);
  }, [n, pos]);

  useEffect(() => {
    if (reduceMotion || !loop) return;
    const timer = setInterval(() => {
      if (touching.current || Date.now() < pausedUntil.current) return;
      goTo(current.current + 1);
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [reduceMotion, loop]);

  const release = () => {
    touching.current = false;
    pausedUntil.current = Date.now() + RESUME_AFTER_MS;
  };

  const pan = useMemo(() => PanResponder.create({
    // Take over only for a sideways swipe, so taps on cards and scrolling the page still work.
    // Capture too: a finger that starts on a card (a button) still swipes the row.
    onMoveShouldSetPanResponder: (_, g) => loop && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
    onMoveShouldSetPanResponderCapture: (_, g) => loop && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
    onPanResponderGrant: () => {
      touching.current = true;
      pos.stopAnimation((v) => { dragFrom.current = v; });
    },
    onPanResponderMove: (_, g) => pos.setValue(dragFrom.current - g.dx / screenWidth),
    onPanResponderRelease: (_, g) => {
      const base = Math.round(dragFrom.current);
      let slot = base;
      if (g.dx < -screenWidth * 0.18 || g.vx < -0.35) slot = base + 1;
      else if (g.dx > screenWidth * 0.18 || g.vx > 0.35) slot = base - 1;
      goTo(slot);
      release();
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => {
      goTo(Math.round(dragFrom.current));
      release();
    },
  }), [loop, pos, screenWidth]);

  if (!n) return null;
  const slots = loop ? [center - 2, center - 1, center, center + 1, center + 2] : [0];
  const shift = Animated.multiply(pos, -screenWidth);
  const active = mod(center);
  return <View>
    <View style={styles.heading}>
      <Text style={styles.headingTitle} accessibilityRole="header">Speakers & panelists</Text>
      <PressableScale onPress={() => router.push(fromSessions ? '/(tabs)/events' : '/speakers')} accessibilityRole="link" accessibilityLabel={fromSessions ? 'See all speaker sessions' : 'See all speakers'} style={styles.seeAll}>
        <Text style={styles.seeAllText}>See all</Text>
      </PressableScale>
    </View>
    <View
      style={[styles.stage, { width: screenWidth, height: size }]}
      onTouchStart={() => { touching.current = true; }}
      onTouchEnd={release}
      onTouchCancel={release}
      {...pan.panHandlers}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: shift }] }]}>
        {slots.map((slot) => {
          const card = cards[mod(slot)];
          return <View
            key={slot}
            style={[styles.page, { left: slot * screenWidth, width: screenWidth, height: size }]}
            accessibilityElementsHidden={slot !== center}
            importantForAccessibility={slot === center ? 'auto' : 'no-hide-descendants'}
          >
            {card.type === 'event' ? <EventCard event={card.event} size={size} /> :
              card.type === 'person' ? <PersonCard person={card.person} size={size} onOpen={setOpen} /> :
                card.type === 'panel' ? <PanelCard people={card.people} size={size} onOpen={setOpen} /> :
                  card.type === 'blankPanel' ? <BlankPanelCard size={size} /> :
                    <BlankSpeakerCard size={size} />}
          </View>;
        })}
      </Animated.View>
    </View>
    {n > 1 ? <View style={styles.dots} accessibilityLabel={`Card ${active + 1} of ${n}`}>
      {cards.map((card, i) => <View key={card.key} style={[styles.dot, i === active && styles.dotActive]} />)}
    </View> : null}
    <PersonSheet person={open} onClose={() => setOpen(null)} />
  </View>;
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: screenPadding, marginBottom: spacing['3'], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headingTitle: { fontFamily: fontFamily.displayBold, fontSize: 26, lineHeight: 34, color: colors.text },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingLeft: spacing['3'] },
  seeAllText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
  stage: { overflow: 'hidden' },
  page: { position: 'absolute', top: 0, alignItems: 'center' },
  card: { borderRadius: radius.cardLg, backgroundColor: colors.stage, borderColor: colors.divider, borderWidth: 1, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderIcon: { opacity: 0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, width: '100%', height: '100%' },
  cell: { backgroundColor: colors.stage, overflow: 'hidden' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: spacing['10'], paddingBottom: spacing['4'], paddingHorizontal: spacing['4'], gap: 2 },
  tag: { alignSelf: 'flex-start', marginBottom: spacing['2'] },
  tagText: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: colors.text, paddingVertical: 3, paddingHorizontal: spacing['2'] },
  title: { fontFamily: fontFamily.displayBold, fontSize: 24, lineHeight: 29, color: '#FFFFFF' },
  meta: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 19, color: 'rgba(255,255,255,0.82)' },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: spacing['3'] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.divider },
  dotActive: { width: 22, backgroundColor: colors.accentText },
});

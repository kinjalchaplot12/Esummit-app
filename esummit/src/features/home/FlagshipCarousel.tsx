import React, { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { PressableScale } from '../../components';
import { useEventsQuery } from '../../data/queries';
import { eventGroup } from '../events/groups';
import { type AppEvent, timeRange, weekdayShortDate } from '../events/model';
import { POSTER_HEIGHT, POSTER_WIDTH, flagshipPoster } from './flagshipPosters';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../theme';

const GAP = spacing['3'];
const SLIDE_MS = 5000;

/**
 * The poster fills the top of the card edge to edge. The frame has the built-in posters' exact
 * shape (4:3), so they fill it with nothing cut off; any other image is fitted whole.
 */
function Poster({ event }: { event: AppEvent }) {
  const [failed, setFailed] = useState(false);
  const localSource = flagshipPoster(event.slug);
  const uri = event.bannerImage || event.image;
  useEffect(() => setFailed(false), [uri]);
  return <View style={styles.poster}>
    {(localSource || uri) && !failed ?
      <Image
        source={localSource ?? { uri: uri! }}
        style={styles.posterImage}
        resizeMode="contain"
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      /> :
      <LinearGradient colors={[colors.surfaceRaised, colors.stage]} style={[StyleSheet.absoluteFill, styles.posterFallback]}>
        <Text style={styles.posterFallbackText} numberOfLines={2}>{event.name}</Text>
      </LinearGradient>}
  </View>;
}

function FlagshipCard({ event, width }: { event: AppEvent; width: number }) {
  const date = event.istDate ? weekdayShortDate(event.istDate) : 'Date to be announced';
  return <PressableScale
    accessibilityRole="button"
    accessibilityLabel={`${event.name}, ${date}, ${timeRange(event)}. Explore event`}
    onPress={() => router.push(`/event/${encodeURIComponent(event.slug)}`)}
    style={[styles.card, { width }]}
  >
    <Poster event={event} />
    <View style={styles.details}>
      <View style={styles.detailsText}>
        <Text style={styles.title} numberOfLines={1}>{event.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{date} · {timeRange(event)}</Text>
        <Text style={styles.venue} numberOfLines={1}>{event.venue}</Text>
      </View>
      <View style={styles.go}>
        <ChevronRight size={18} color={colors.text} strokeWidth={iconStroke} />
      </View>
    </View>
  </PressableScale>;
}

export function FlagshipCarousel(): React.JSX.Element | null {
  const { data: events } = useEventsQuery();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - screenPadding * 2 - 20, 420);
  const list = (events ?? []).filter((event) => eventGroup(event) === 'flagship');
  const scroller = useRef<ScrollView>(null);
  const index = useRef(0);
  const manualUntil = useRef(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    index.current = 0;
    setActive(0);
    scroller.current?.scrollTo({ x: 0, animated: false });
  }, [cardWidth, list.length]);

  useEffect(() => {
    if (list.length < 2) return;
    const timer = setInterval(() => {
      if (Date.now() < manualUntil.current) return;
      const next = (index.current + 1) % list.length;
      index.current = next;
      setActive(next);
      scroller.current?.scrollTo({ x: next * (cardWidth + GAP), animated: true });
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [cardWidth, list.length]);

  if (!list.length) return null;
  return <View>
    <View style={styles.heading}>
      <Text style={styles.headingTitle} accessibilityRole="header">Flagship events</Text>
      <PressableScale onPress={() => router.push('/(tabs)/events')} accessibilityRole="link" accessibilityLabel="See all flagship events" style={styles.seeAll}>
        <Text style={styles.seeAllText}>See all</Text>
      </PressableScale>
    </View>
    <ScrollView
      ref={scroller}
      horizontal
      snapToInterval={cardWidth + GAP}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => { manualUntil.current = Date.now() + 10000; }}
      onMomentumScrollEnd={(e) => {
        const next = Math.max(0, Math.min(list.length - 1, Math.round(e.nativeEvent.contentOffset.x / (cardWidth + GAP))));
        index.current = next;
        setActive(next);
      }}
      contentContainerStyle={styles.rail}
    >
      {list.map((event) => <FlagshipCard key={event.id} event={event} width={cardWidth} />)}
    </ScrollView>
    {list.length > 1 ? <View style={styles.dots} accessibilityLabel={`Flagship event ${active + 1} of ${list.length}`}>
      {list.map((event, i) => <View key={event.id} style={[styles.dot, i === active && styles.dotActive]} />)}
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: screenPadding, marginBottom: spacing['3'], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headingTitle: { fontFamily: fontFamily.displayBold, fontSize: 26, lineHeight: 34, color: colors.text },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingLeft: spacing['3'] },
  seeAllText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
  rail: { paddingHorizontal: screenPadding, gap: GAP },
  card: { borderRadius: radius.cardLg, backgroundColor: colors.surface, borderColor: colors.divider, borderWidth: 1, overflow: 'hidden' },
  poster: { width: '100%', aspectRatio: POSTER_WIDTH / POSTER_HEIGHT, backgroundColor: colors.stage },
  // Explicit size: without it a bundled image draws at its own pixel size and only a corner shows.
  posterImage: { width: '100%', height: '100%' },
  posterFallback: { alignItems: 'center', justifyContent: 'center', padding: spacing['5'] },
  posterFallbackText: { fontFamily: fontFamily.displayBold, fontSize: 30, color: colors.text, textAlign: 'center' },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    paddingHorizontal: spacing['4'],
    paddingVertical: spacing['3'],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  detailsText: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.displayBold, fontSize: 19, lineHeight: 24, color: colors.text },
  meta: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: colors.accentText },
  venue: { fontFamily: fontFamily.bodyMedium, fontSize: 12, color: colors.textSecondary },
  go: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: spacing['3'] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.divider },
  dotActive: { width: 22, backgroundColor: colors.accentText },
});

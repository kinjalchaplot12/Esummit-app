/**
 * Onboarding — /onboarding (ui-redesign-v2-spec.md §5 "Onboarding")
 * Shown once, on first launch (flag in src/lib/introFlag.ts, checked in app/_layout.tsx).
 * Three swipeable slides (FlatList paging) → Login.
 *   Top: 3-segment progress bar + Skip
 *   Art (top ~half): 1 jharokha window + live event card, 2 circles + calendar tile,
 *                    3 a tilted mini pass ticket. Each rises in when its slide is shown.
 *   Text: big title + one line; bottom: "Next" / "Get started"
 */

import React, { useEffect, useId, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { ClipPath, Defs, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CalendarDays, Mic } from 'lucide-react-native';
import { Glass, JAALI_PATH, JAALI_TILE, Jaali, LivePing, Screen, TactileButton } from '../../src/components';
import { Sheen } from '../../src/features/passes/PassCard';
import { markIntroSeen } from '../../src/lib/introFlag';
import {
  colors,
  fontFamily,
  iconStroke,
  placeholderTone,
  radius,
  spotlight,
  ticket,
  ticketGradient,
  typography,
} from '../../src/theme';

interface Slide {
  key: string;
  title: string;
  subtitle: string;
  Art: () => React.JSX.Element;
}

const SLIDES: Slide[] = [
  {
    key: 'ideas',
    title: 'Where ideas meet investors',
    subtitle: 'Pitch, network and learn from founders who have done it.',
    Art: JharokhaArt,
  },
  {
    key: 'events',
    title: 'Never miss an event',
    subtitle: 'Every talk, workshop and competition, in one schedule.',
    Art: CirclesArt,
  },
  {
    key: 'pass',
    title: 'Your pass, in your pocket',
    subtitle: 'Walk in with a QR pass. No printouts needed.',
    Art: TicketArt,
  },
];

const PAD = 24;

export default function OnboardingScreen(): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;
  const artHeight = Math.round(height * 0.5);

  const finish = async () => {
    await markIntroSeen();
    router.replace('/(auth)/login');
  };

  const next = () => {
    if (isLast) finish();
    else listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View
          style={styles.segments}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
        >
          {SLIDES.map((s, i) => (
            <Segment key={s.key} filled={i <= index} />
          ))}
        </View>
        <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel="Skip the intro" style={styles.skip}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View style={{ width }}>
            <View style={[styles.artArea, { height: artHeight }]} importantForAccessibility="no-hide-descendants">
              <RiseIn active={i === index}>
                <item.Art />
              </RiseIn>
            </View>
            <View style={styles.text}>
              <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
                {item.title}
              </Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <TactileButton label={isLast ? 'Get started' : 'Next'} onPress={next} size="lg" fullWidth />
      </View>
    </Screen>
  );
}

/** One progress segment: an aubergine track that fills lavender when reached. */
function Segment({ filled }: { filled: boolean }) {
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(filled ? 1 : 0);
  useEffect(() => {
    fill.value = reduceMotion ? (filled ? 1 : 0) : withTiming(filled ? 1 : 0, { duration: 300 });
  }, [filled, fill, reduceMotion]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <View style={styles.segment}>
      <Animated.View style={[styles.segmentFill, fillStyle]} />
    </View>
  );
}

/** Rises 14px and fades in over 500ms each time its slide becomes the active one. */
function RiseIn({ active, children }: { active: boolean; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) {
      p.value = 1;
      return;
    }
    if (active) {
      p.value = 0;
      p.value = withTiming(1, { duration: 500 });
    }
  }, [active, p, reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 14 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

// ─── Slide 1: jharokha window + live event card ──────────────────────────────

const J_W = 230;
const J_H = 270;
/** Rajasthani arched window: straight sides, a rounded-pointed arch on top. */
const JHAROKHA = `M1 ${J_H} V112 C1 46 ${J_W * 0.3} 10 ${J_W / 2} 1 C${J_W * 0.7} 10 ${J_W - 1} 46 ${J_W - 1} 112 V${J_H} Z`;

function JharokhaArt() {
  const id = useId().replace(/:/g, '');
  return (
    <View style={styles.jharokha}>
      <Svg width={J_W} height={J_H}>
        <Defs>
          <ClipPath id={`c${id}`}>
            <Path d={JHAROKHA} />
          </ClipPath>
          <Pattern id={`p${id}`} width={JAALI_TILE} height={JAALI_TILE} patternUnits="userSpaceOnUse">
            <Path d={JAALI_PATH} stroke={colors.accent} strokeWidth={1} fill="none" opacity={0.12} />
          </Pattern>
          <RadialGradient id={`s${id}`} cx="50%" cy="0%" rx="70%" ry="55%" fx="50%" fy="0%">
            <Stop offset="0" stopColor={spotlight.color} stopOpacity={spotlight.opacity} />
            <Stop offset="1" stopColor={spotlight.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path d={JHAROKHA} fill={colors.stage} />
        <Rect width={J_W} height={J_H} fill={`url(#p${id})`} clipPath={`url(#c${id})`} />
        <Rect width={J_W} height={J_H} fill={`url(#s${id})`} clipPath={`url(#c${id})`} />
        <Path d={JHAROKHA} fill="none" stroke={colors.accentText} strokeOpacity={0.35} strokeWidth={1.5} />
      </Svg>
      <Glass radius={16} style={styles.liveCard}>
        <View style={styles.liveInner}>
          <View style={[styles.thumb, { backgroundColor: placeholderTone(0) }]}>
            <Mic size={18} color={colors.accent} strokeWidth={iconStroke} />
          </View>
          <View style={styles.liveText}>
            <Text style={styles.liveName}>Pitch Perfect</Text>
            <View style={styles.liveRow}>
              <LivePing />
              <Text style={styles.liveStatus}>Live in VLTC</Text>
            </View>
          </View>
        </View>
      </Glass>
    </View>
  );
}

// ─── Slide 2: circles + calendar tile (same art as before) ───────────────────

const RING = 280;
const CIRCLE = 216;
const ORB = 56;
const TILE = 104;

function CirclesArt() {
  return (
    <View style={styles.circles}>
      <View style={styles.ring} />
      <View style={styles.circle} />
      <View style={styles.orb} />
      <View style={styles.calTile}>
        <CalendarDays size={44} color={colors.accent} strokeWidth={iconStroke} />
      </View>
    </View>
  );
}

// ─── Slide 3: mini pass ticket, tilted ───────────────────────────────────────

const T_W = 220;
const QR_CELLS = 9;
/** A fixed QR-like pattern (not a real code): 1 = dark square. */
const QR_BITS = [
  '111010111',
  '101001101',
  '111011111',
  '000110000',
  '110101011',
  '001010110',
  '111001011',
  '101110100',
  '111011101',
];

function TicketArt() {
  const cell = 10;
  return (
    // The tilt has its own view, separate from RiseIn's animated transform, so the rise-in never resets it.
    <View style={styles.tilt}>
      <View style={styles.miniTicket}>
        <LinearGradient colors={ticketGradient} start={{ x: 0.32, y: 0 }} end={{ x: 0.68, y: 1 }} style={styles.miniTop}>
          <Jaali opacity={0.13} />
          <Sheen />
          <Text style={styles.miniSummit}>E-Summit ’27</Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.miniTier}>E-Summit Pass</Text>
        </LinearGradient>
        <View style={styles.miniStub}>
          <Svg width={cell * QR_CELLS} height={cell * QR_CELLS}>
            {QR_BITS.flatMap((row, y) =>
              row
                .split('')
                .map((bit, x) =>
                  bit === '1' ? (
                    <Rect key={`${x}-${y}`} x={x * cell + 1} y={y * cell + 1} width={cell - 2} height={cell - 2} rx={1.5} fill={ticket.ink} />
                  ) : null,
                ),
            )}
          </Svg>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: PAD, paddingRight: PAD - 10, minHeight: 44 },
  segments: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  segmentFill: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
  skip: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  skipText: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.textSecondary },

  artArea: { alignItems: 'center', justifyContent: 'center' },
  text: { paddingHorizontal: PAD, gap: 12 },
  title: { ...typography.onboardingTitle, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24, color: colors.textSecondary },
  footer: { paddingHorizontal: PAD, paddingBottom: 16, paddingTop: 12 },

  // Slide 1
  jharokha: { width: J_W, height: J_H },
  liveCard: { position: 'absolute', right: -46, bottom: 34 },
  liveInner: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  thumb: { width: 44, height: 55, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  liveText: { gap: 4 },
  liveName: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: colors.text },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveStatus: { fontFamily: fontFamily.bodySemiBold, fontSize: 12.5, color: colors.success },

  // Slide 2
  circles: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  ring: { ...StyleSheet.absoluteFill, borderRadius: RING / 2, borderWidth: 1, borderColor: colors.divider },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, backgroundColor: colors.primary },
  orb: {
    position: 'absolute',
    bottom: 30,
    left: 28,
    width: ORB,
    height: ORB,
    borderRadius: ORB / 2,
    backgroundColor: colors.accent,
  },
  calTile: {
    position: 'absolute',
    width: TILE,
    height: TILE,
    borderRadius: radius.cardLg,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Slide 3
  tilt: { transform: [{ rotate: '-6deg' }] },
  miniTicket: { width: T_W, borderRadius: radius.list, overflow: 'hidden' },
  miniTop: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, overflow: 'hidden' },
  miniSummit: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, color: ticket.summit },
  miniTier: { fontFamily: fontFamily.display, fontSize: 30, lineHeight: 32, color: colors.text, marginTop: 4 },
  miniStub: { backgroundColor: ticket.stub, alignItems: 'center', paddingVertical: 20 },
});

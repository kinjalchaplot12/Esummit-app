/**
 * Onboarding — /onboarding
 * Shown once, on first launch (flag in src/lib/introFlag.ts, checked in app/_layout.tsx).
 * Three swipeable slides (FlatList paging) → Login.
 */

import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { CalendarDays, QrCode, Rocket, type LucideIcon } from 'lucide-react-native';
import { Button, LogoBox, Screen } from '../../src/components';
import { markIntroSeen } from '../../src/lib/introFlag';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../../src/theme';

/** Where the small Lavender circle sits around the big purple one. */
type OrbPosition = Pick<ViewStyle, 'top' | 'bottom' | 'left' | 'right'>;

interface Slide {
  key: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  orb: OrbPosition;
}

const SLIDES: Slide[] = [
  {
    key: 'ideas',
    icon: Rocket,
    title: 'Where ideas meet investors',
    subtitle: 'Pitch, network and learn from founders who have done it.',
    orb: { top: 34, right: 30 },
  },
  {
    key: 'events',
    icon: CalendarDays,
    title: 'Never miss an event',
    subtitle: 'Every talk, workshop and competition, in one schedule.',
    orb: { bottom: 30, left: 28 },
  },
  {
    key: 'pass',
    icon: QrCode,
    title: 'Your pass, in your pocket',
    subtitle: 'Walk in with a QR pass. No printouts needed.',
    orb: { top: 30, left: 36 },
  },
];

const ART = 280; // thin outer ring
const CIRCLE = 216; // large primary circle
const ORB = 56; // small Lavender circle
const TILE = 104; // dark icon tile
const DOT = 8;
const DOT_ACTIVE = 28;

export default function OnboardingScreen(): React.JSX.Element {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
  });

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
      <View style={styles.topRow}>
        <LogoBox />
        {!isLast ? (
          <Button label="Skip" variant="text" size="sm" onPress={finish} />
        ) : null}
      </View>

      <Animated.FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <SlideArt icon={item.icon} orb={item.orb} />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
        >
          {SLIDES.map((s, i) => (
            <Dot key={s.key} i={i} scrollX={scrollX} width={width} />
          ))}
        </View>
        <Button
          label={isLast ? 'Get started' : 'Next'}
          variant={isLast ? 'white' : 'primary'}
          onPress={next}
          fullWidth
          size="lg"
        />
      </View>
    </Screen>
  );
}

/** Thin outer ring → big Rebecca Purple circle → Lavender orb → dark tile with a line icon. */
function SlideArt({ icon: Icon, orb }: { icon: LucideIcon; orb: OrbPosition }) {
  return (
    <View style={styles.art} importantForAccessibility="no-hide-descendants">
      <View style={styles.ring} />
      <View style={styles.circle} />
      <View style={[styles.orb, orb]} />
      <View style={styles.tile}>
        <Icon size={44} color={colors.accent} strokeWidth={1.5} />
      </View>
    </View>
  );
}

/** Stretches to DOT_ACTIVE and turns Lavender as its slide scrolls into view. */
function Dot({ i, scrollX, width }: { i: number; scrollX: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => {
    const range = [(i - 1) * width, i * width, (i + 1) * width];
    return {
      width: interpolate(scrollX.value, range, [DOT, DOT_ACTIVE, DOT], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(scrollX.value, range, [
        colors.cardBorder,
        colors.accent,
        colors.cardBorder,
      ]),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingTop: spacing['2'],
    minHeight: 52,
  },
  slide: {
    flex: 1,
    paddingHorizontal: spacing['8'],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['3'],
  },
  art: {
    width: ART,
    height: ART,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['10'],
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderRadius: ART / 2,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: colors.primary,
  },
  orb: {
    position: 'absolute',
    width: ORB,
    height: ORB,
    borderRadius: ORB / 2,
    backgroundColor: colors.accent,
  },
  tile: {
    position: 'absolute',
    width: TILE,
    height: TILE,
    borderRadius: radius.cardLg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['3xl'],
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: fontSize.base * 1.5,
  },
  footer: { paddingHorizontal: screenPadding, paddingBottom: spacing['4'], gap: spacing['6'] },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing['2'] },
  dot: { height: DOT, borderRadius: DOT / 2 },
});

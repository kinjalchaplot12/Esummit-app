/**
 * TabBar — bottom tab bar (Redesign v2), docked to the bottom edge.
 *   Bar:      full width, top corners 24, Glass (tintBar) so content scrolls visibly
 *             underneath, hairline top border. 64 tall + the bottom safe-area inset.
 *   Active:   snow icon (stroke 2.25, scale 1.12) with a soft orchid glow in the
 *             icon's own shape, bold snow label, and a 22×3 lavender line on the top
 *             edge that springs across to the new tab.
 *   Inactive: textTertiary icon (stroke 1.75) and label.
 *   A selection haptic on every tab change.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, MapPin, Ticket, User, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, glass, iconStroke, iconStrokeActive, palette, radius, spacing, tabBar, typography } from '../theme';
import { Glass } from './Glass';
import { PressableScale } from './PressableScale';

/** Route name → icon. Keys must match files in app/(tabs). */
const ICONS: Record<string, LucideIcon> = {
  index: House,
  events: CalendarDays,
  map: MapPin,
  passes: Ticket,
  profile: User,
};

const ICON_SIZE = 22;
const LINE_WIDTH = 22;
const SPRING = { damping: 18, stiffness: 180, mass: 0.8 };

/** Bottom padding a tab screen needs so its last item clears the bar (bar + inset + 24). */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  return tabBar.height + insets.bottom + spacing['6'];
}

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const tabWidth = width / state.routes.length;

  // Centre of the active tab; the top line follows it.
  const x = useSharedValue(0);
  useEffect(() => {
    if (!tabWidth) return;
    const target = tabWidth * state.index + tabWidth / 2;
    x.value = reduceMotion || x.value === 0 ? target : withSpring(target, SPRING);
  }, [state.index, tabWidth, reduceMotion, x]);

  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - LINE_WIDTH / 2 }] }));

  return (
    <Glass tint="tintBar" style={[styles.bar, { paddingBottom: insets.bottom }]} bordered={false}>
      <View pointerEvents="none" style={styles.topLine} />
      <View style={styles.row} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View pointerEvents="none" style={[styles.indicator, lineStyle]} /> : null}

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const Icon = ICONS[route.name] ?? House;
          // A dot on the icon when there's something new (Profile: unread notifications).
          const badge = options.tabBarBadge;
          const hasBadge = badge !== undefined && badge !== null && badge !== 0 && badge !== '';

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => undefined);
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <PressableScale
              key={route.key}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={hasBadge ? `${label}, ${badge} new` : label}
              style={styles.tab}
            >
              <View>
                <TabIcon Icon={Icon} focused={focused} />
                {hasBadge ? <View pointerEvents="none" style={styles.badgeDot} /> : null}
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.label, focused && styles.labelActive]}>
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </Glass>
  );
}

/**
 * The active icon glows orchid in its own outline: see-through, thicker-stroked
 * orchid copies of the icon sit behind the snow icon (works on Android too, where
 * shadows can't follow an icon's shape). The glow fades in over 220ms.
 */
function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const reduceMotion = useReducedMotion();
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    on.value = reduceMotion ? (focused ? 1 : 0) : withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focused, on, reduceMotion]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + on.value * 0.12 }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: on.value }));

  return (
    <Animated.View style={[styles.icon, iconStyle]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, glowStyle]}>
        <View style={[StyleSheet.absoluteFill, styles.center, styles.glowOuter]}>
          {/* Glow layers: thick, faded copies of the icon's own outline (not the icon itself). */}
          <Icon size={ICON_SIZE} color={palette.orchid} strokeWidth={7} />
        </View>
        <View style={[StyleSheet.absoluteFill, styles.center, styles.glowInner]}>
          <Icon size={ICON_SIZE} color={palette.orchid} strokeWidth={4.5} />
        </View>
      </Animated.View>
      <Icon
        size={ICON_SIZE}
        color={focused ? colors.text : colors.textTertiary}
        strokeWidth={focused ? iconStrokeActive : iconStroke}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.tabBar,
    borderTopRightRadius: radius.tabBar,
  },
  /** Hairline along the top edge. */
  topLine: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: radius.tabBar,
    borderTopRightRadius: radius.tabBar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: glass.border,
  },
  row: { flexDirection: 'row', height: tabBar.height },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  icon: { width: 44, height: 28, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  glowOuter: {
    opacity: 0.35,
    shadowColor: palette.orchid,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  glowInner: { opacity: 0.55 },
  /** 22×3 lavender line on the very top edge above the active tab. */
  indicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LINE_WIDTH,
    height: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: colors.accent,
  },
  /** Unread dot on the icon's top-right. */
  badgeDot: {
    position: 'absolute',
    top: 1,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.accent,
  },
  label: { ...typography.tabLabel, color: colors.textSecondary },
  labelActive: { fontFamily: fontFamily.bodyBold, color: colors.text },
});

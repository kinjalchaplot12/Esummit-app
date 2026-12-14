/**
 * TabBar — bottom tab bar (Redesign v2), docked to the bottom edge.
 *   Bar:      full width, top corners 24, Glass (tintBar) so content scrolls visibly
 *             underneath, hairline top border. 64 tall + the bottom safe-area inset.
 *   Active:   a rounded pill behind the icon and label, in the same purple gradient as
 *             the selected tiles on Map and Events (tactile.gradient), that springs across
 *             to the new tab. Snow icon (stroke 2.25) and bold snow label on it. No glow.
 *   Inactive: textTertiary icon (stroke 1.75) and label.
 *   A selection haptic on every tab change.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, MapPin, Ticket, User, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, glass, iconStroke, iconStrokeActive, radius, spacing, tabBar, tactile, typography } from '../theme';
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
/** The active pill: inset from the tab's edges and from the bar's top and bottom. */
const PILL_INSET_X = 6;
const PILL_INSET_Y = 7;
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

  // Centre of the active tab; the pill follows it.
  const x = useSharedValue(0);
  useEffect(() => {
    if (!tabWidth) return;
    const target = tabWidth * state.index + tabWidth / 2;
    x.value = reduceMotion || x.value === 0 ? target : withSpring(target, SPRING);
  }, [state.index, tabWidth, reduceMotion, x]);

  const pillWidth = Math.max(0, tabWidth - PILL_INSET_X * 2);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - pillWidth / 2 }] }));

  return (
    <Glass tint="tintBar" style={[styles.bar, { paddingBottom: insets.bottom }]} bordered={false}>
      <View pointerEvents="none" style={styles.topLine} />
      <View style={styles.row} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Animated.View pointerEvents="none" style={[styles.pill, { width: pillWidth }, pillStyle]}>
            <LinearGradient colors={tactile.gradient} locations={tactile.locations} style={StyleSheet.absoluteFill} />
          </Animated.View>
        ) : null}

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

/** Snow and a little bolder when active (on the purple pill), grey otherwise. No glow. */
function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  return (
    <View style={[styles.icon, styles.center]}>
      <Icon
        size={ICON_SIZE}
        color={focused ? colors.text : colors.textTertiary}
        strokeWidth={focused ? iconStrokeActive : iconStroke}
      />
    </View>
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
  /** The sliding purple pill behind the active tab. */
  pill: {
    position: 'absolute',
    left: 0,
    top: PILL_INSET_Y,
    bottom: PILL_INSET_Y,
    borderRadius: radius.tile,
    overflow: 'hidden',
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

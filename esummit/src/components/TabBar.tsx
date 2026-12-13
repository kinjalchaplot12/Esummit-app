/**
 * TabBar — bottom tab bar, docked to the bottom edge of the screen.
 *   Bar:       full width, rounded top corners, top border; it grows by the
 *              phone's bottom safe area so nothing sits under the gesture bar.
 *   Highlight: the active icon glows in its own shape (no circle or box), and a
 *              short bar on the top edge slides to the new tab when you switch.
 *   Active:    white icon, slightly larger, bold white label.
 *   Inactive:  muted icon + label.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, MapPin, Ticket, User, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, fontSize, radius, spacing, tabBar } from '../theme';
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
const LINE_WIDTH = 28;
const SPRING = { damping: 18, stiffness: 180, mass: 0.8 };

/** Bottom padding a tab screen needs so its last item clears the bar. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  return tabBar.height + insets.bottom + spacing['6'];
}

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const tabWidth = width / count;

  // Centre of the active tab; the glow and the top line follow it.
  const x = useSharedValue(0);
  useEffect(() => {
    if (!tabWidth) return;
    const target = tabWidth * state.index + tabWidth / 2;
    x.value = reduceMotion || x.value === 0 ? target : withSpring(target, SPRING);
  }, [state.index, tabWidth, reduceMotion, x]);

  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - LINE_WIDTH / 2 }] }));

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      <View style={styles.row} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View pointerEvents="none" style={[styles.line, lineStyle]} /> : null}

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const Icon = ICONS[route.name] ?? House;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };

          return (
            <PressableScale
              key={route.key}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={styles.tab}
            >
              <TabIcon Icon={Icon} focused={focused} />
              <Text numberOfLines={1} style={[styles.label, focused && styles.labelActive]}>
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

/**
 * The active icon glows in its own outline: purple copies of the same icon
 * with thicker, see-through strokes sit behind the white icon (this works on
 * Android too, where shadows can't follow an icon's shape). The glow fades in
 * and the icon grows a little when the tab becomes active.
 */
function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focused, on]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + on.value * 0.12 }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: on.value }));

  return (
    <Animated.View style={[styles.icon, iconStyle]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, glowStyle]}>
        <View style={[StyleSheet.absoluteFill, styles.center, styles.glowOuter]}>
          <Icon size={ICON_SIZE} color={colors.primary} strokeWidth={7} />
        </View>
        <View style={[StyleSheet.absoluteFill, styles.center, styles.glowInner]}>
          <Icon size={ICON_SIZE} color={colors.primary} strokeWidth={4.5} />
        </View>
      </Animated.View>
      <Icon size={ICON_SIZE} color={focused ? colors.text : colors.textMuted} strokeWidth={focused ? 2.25 : 1.75} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.tabBar,
    borderTopRightRadius: radius.tabBar,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.cardBorder,
  },
  row: { flexDirection: 'row', height: tabBar.height },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  icon: { width: 44, height: 30, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  /** Icon-shaped glow layers; on iOS the shadow softens them further. */
  glowOuter: {
    opacity: 0.35,
    shadowColor: colors.primary,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  glowInner: { opacity: 0.6 },
  /** Short bar on the top edge above the active tab. */
  line: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LINE_WIDTH,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: colors.accent,
  },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xxs, color: colors.textMuted },
  labelActive: { fontFamily: fontFamily.bodyBold, color: colors.text },
});

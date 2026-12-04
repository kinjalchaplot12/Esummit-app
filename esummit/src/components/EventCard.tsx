/**
 * EventCard — square event card. Pass `size` for a fixed square (horizontal
 * rails), or omit it to fill the parent's width (grids).
 * No image → Indigo Ink placeholder with the category icon.
 * `status` swaps the category badge for a "● LIVE" (Mint) or "Up next" badge.
 */

import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import {
  Award,
  Clock,
  Lightbulb,
  Mic,
  Store,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import type { EventCategory, SummitEvent } from '../data/types';
import { colors, fontFamily, fontSize, radius, spacing } from '../theme';
import { Badge } from './Badge';

export const categoryIcons: Record<EventCategory, LucideIcon> = {
  Competition: Trophy,
  Talk: Mic,
  Workshop: Lightbulb,
  Expo: Store,
  Networking: Users,
  Ceremony: Award,
};

interface EventCardProps {
  event: SummitEvent;
  /** Fixed width = height. Omit to fill the parent's width. */
  size?: number;
  status?: 'live' | 'next';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const statusLabel = { live: '● LIVE', next: 'Up next' } as const;

export function EventCard({ event, size, status, onPress, style }: EventCardProps) {
  const Icon = categoryIcons[event.category];
  const handlePress = onPress ?? (() => router.push(`/event/${event.id}`));

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${status === 'live' ? 'Live now: ' : status === 'next' ? 'Up next: ' : ''}${event.name}. ${event.category}. ${event.startTime} at ${event.venue}`}
      style={({ pressed }) => [
        styles.card,
        size ? { width: size, height: size } : styles.fill,
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.media}>
        {event.image ? (
          <Image source={{ uri: event.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <Icon size={32} color={colors.accent} strokeWidth={1.5} />
        )}
        {status ? (
          <Badge
            label={statusLabel[status]}
            tone={status === 'live' ? 'success' : 'accent'}
            style={styles.badge}
          />
        ) : (
          <Badge label={event.category} style={styles.badge} />
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {event.name}
        </Text>
        <View style={styles.meta}>
          <Clock size={12} color={colors.textMuted} strokeWidth={2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {event.startTime} · {event.venue}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  fill: { width: '100%', aspectRatio: 1 },
  pressed: { opacity: 0.85 },
  media: {
    flex: 1,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { position: 'absolute', top: spacing['2'], left: spacing['2'] },
  body: { paddingHorizontal: spacing['3'], paddingVertical: 10, gap: spacing['1'] },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.base, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing['1'] },
  metaText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },
});

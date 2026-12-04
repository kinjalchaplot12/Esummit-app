/** QuickLinks — 4 icon tiles in a row: Schedule, Speakers, Sponsors, Help. */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { CalendarDays, CircleHelp, Handshake, Mic, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, fontSize, radius, spacing } from '../../theme';

const links: { label: string; icon: LucideIcon; href: Href }[] = [
  { label: 'Schedule', icon: CalendarDays, href: '/(tabs)/events' },
  { label: 'Speakers', icon: Mic, href: '/speakers' },
  { label: 'Sponsors', icon: Handshake, href: '/sponsors' },
  { label: 'Help', icon: CircleHelp, href: '/help' },
];

export function QuickLinks(): React.JSX.Element {
  return (
    <View style={styles.row}>
      {links.map(({ label, icon: Icon, href }) => (
        <Pressable
          key={label}
          onPress={() => router.push(href)}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={styles.tile}>
            <Icon size={24} color={colors.accent} strokeWidth={1.75} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['3'] },
  item: { flex: 1, alignItems: 'center', gap: spacing['2'] },
  pressed: { opacity: 0.7 },
  tile: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 72,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xs, color: colors.text },
});

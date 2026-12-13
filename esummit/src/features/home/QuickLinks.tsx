/** QuickLinks — 4 icon tiles in a row: Schedule, Speakers, Sponsors, Emergency. */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { CalendarDays, Handshake, Mic, Siren, type LucideIcon } from 'lucide-react-native';
import { PressableScale } from '../../components';
import { colors, fontFamily, iconStroke, radius, spacing } from '../../theme';

const links: { label: string; icon: LucideIcon; href: Href }[] = [
  { label: 'Schedule', icon: CalendarDays, href: '/(tabs)/events' },
  { label: 'Speakers', icon: Mic, href: '/speakers' },
  { label: 'Sponsors', icon: Handshake, href: '/sponsors' },
  { label: 'Emergency', icon: Siren, href: '/help' },
];

export function QuickLinks(): React.JSX.Element {
  return (
    <View style={styles.row}>
      {links.map(({ label, icon: Icon, href }) => (
        <PressableScale
          key={label}
          onPress={() => router.push(href)}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={styles.item}
        >
          <View style={styles.tile}>
            <Icon size={24} color={colors.accent} strokeWidth={iconStroke} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing['3'] },
  item: { flex: 1, alignItems: 'center', gap: spacing['2'] },
  tile: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 72,
    borderRadius: radius.tile,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.text },
});

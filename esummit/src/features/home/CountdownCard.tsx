/**
 * CountdownCard — Rebecca Purple card counting down to summit.startDate,
 * ticking every second, with a white "Get your pass" button → Passes tab.
 * Owns its own 1s timer so the rest of Home doesn't re-render each tick.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '../../components';
import { summit } from '../../data/placeholder';
import { countdownTo } from '../../lib/schedule';
import { istInstant } from '../events/model';
import { useNow } from '../../lib/useNow';
import { colors, fontFamily, fontSize, radius, spacing } from '../../theme';

/** Midnight India time on day 1, wherever the phone is. */
const target = istInstant(summit.startDate);
const pad = (n: number) => String(n).padStart(2, '0');

export function CountdownCard(): React.JSX.Element {
  const c = countdownTo(target, useNow(1000));
  const units = [
    { label: 'Days', value: c.days },
    { label: 'Hours', value: c.hours },
    { label: 'Mins', value: c.mins },
    { label: 'Secs', value: c.secs },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{c.done ? 'SUMMIT IS LIVE' : 'SUMMIT STARTS IN'}</Text>

      <View
        style={styles.row}
        accessible
        accessibilityLabel={`${c.days} days, ${c.hours} hours, ${c.mins} minutes until the summit starts`}
      >
        {units.map((u) => (
          <View key={u.label} style={styles.box}>
            <Text style={styles.value}>{pad(u.value)}</Text>
            <Text style={styles.unit}>{u.label}</Text>
          </View>
        ))}
      </View>

      <Button
        label="Get your pass"
        variant="white"
        fullWidth
        onPress={() => router.push('/(tabs)/passes')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: radius.cardLg,
    padding: spacing['5'],
    gap: spacing['4'],
  },
  label: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 1.2,
    color: colors.onPrimary,
  },
  row: { flexDirection: 'row', gap: spacing['2'] },
  box: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing['3'],
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
  },
  value: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontFamily: fontFamily.body, fontSize: fontSize.xxs, color: colors.accent, marginTop: 2 },
});

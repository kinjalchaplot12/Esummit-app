/** Welcome — "WELCOME TO", summit name + year (Lavender), "2 days · 12 events". */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { summit } from '../../data/placeholder';
import { useEventsQuery } from '../../data/queries';
import { colors, fontFamily, fontSize, lineHeight, spacing } from '../../theme';

const year = summit.startDate.slice(0, 4);

export function Welcome(): React.JSX.Element {
  const { data: events } = useEventsQuery();

  return (
    <View style={styles.welcome}>
      <Text style={styles.kicker}>WELCOME TO</Text>
      <Text style={styles.name} accessibilityRole="header">
        {summit.name} <Text style={styles.year}>{year}</Text>
      </Text>
      <Text style={styles.subtitle}>
        {summit.days.length} days{events ? ` · ${events.length} events` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { gap: spacing['1'] },
  kicker: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  name: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['5xl'],
    lineHeight: fontSize['5xl'] * lineHeight.tight,
    color: colors.text,
  },
  year: { color: colors.accent },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
});

/** CtaCard — server-sent call to action ("Hackathon registrations close tonight"). */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../components';
import { colors, fontFamily, fontSize, lineHeight, radius, spacing } from '../../../theme';
import { openAction } from '../openAction';
import type { CtaSection } from '../schema';

export function CtaCard({ section }: { section: CtaSection }): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <Text style={styles.title} accessibilityRole="header">
          {section.title}
        </Text>
        {section.subtitle ? <Text style={styles.subtitle}>{section.subtitle}</Text> : null}
      </View>
      <Button
        label={section.action.label}
        onPress={() => openAction(section.action.url)}
        variant="white"
        size="sm"
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing['4'],
    padding: spacing['5'],
    borderRadius: radius.cardLg,
    backgroundColor: colors.secondary,
  },
  text: { gap: spacing['1'] },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize.xl * lineHeight.tight,
    color: colors.onPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * lineHeight.normal,
    color: colors.passMuted,
  },
  button: { alignSelf: 'flex-start' },
});

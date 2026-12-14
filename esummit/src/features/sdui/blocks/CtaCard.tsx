/** Call-to-action card (e.g. "Vote for your favourite creators"): a flat surface card with the tactile main action. */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TactileButton } from '../../../components';
import { colors, fontFamily, radius, spacing, typography } from '../../../theme';
import { openAction } from '../openAction';
import type { CtaSection } from '../schema';

export function CtaCard({ section }: { section: CtaSection }): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
          {section.title}
        </Text>
        {section.subtitle ? <Text style={styles.subtitle}>{section.subtitle}</Text> : null}
      </View>
      <TactileButton
        label={section.action.label}
        onPress={() => openAction(section.action.url)}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing['4'],
    padding: spacing['5'],
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  text: { gap: spacing['1'] },
  title: { ...typography.sectionTitle, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  button: { alignSelf: 'flex-start' },
});

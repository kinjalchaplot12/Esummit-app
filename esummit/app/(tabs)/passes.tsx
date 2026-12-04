/**
 * Passes — /passes (PLACEHOLDER LAYOUT: replaced when the Passes screen spec arrives)
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check } from 'lucide-react-native';
import { Button, TabScreen } from '../../src/components';
import { passTiers, summit } from '../../src/data/placeholder';
import { formatPrice } from '../../src/lib/format';
import { colors, fontFamily, fontSize, passGradient, radius, spacing } from '../../src/theme';

export default function PassesScreen(): React.JSX.Element {
  return (
    <TabScreen contentStyle={styles.content}>
      <Text style={styles.title}>Passes</Text>

      <LinearGradient {...passGradient} style={styles.pass}>
        <Text style={styles.passLabel}>{summit.name}</Text>
        <Text style={styles.passName}>Your pass will appear here</Text>
      </LinearGradient>

      {passTiers.map((t) => (
        <View key={t.id} style={styles.tier}>
          <View style={styles.tierTop}>
            <Text style={styles.tierName}>{t.name}</Text>
            <Text style={styles.price}>{formatPrice(t.price)}</Text>
          </View>
          {t.includes.map((line) => (
            <View key={line} style={styles.include}>
              <Check size={16} color={colors.success} strokeWidth={2} />
              <Text style={styles.includeText}>{line}</Text>
            </View>
          ))}
          <Button label="Get pass" variant="outline" onPress={() => undefined} fullWidth style={styles.cta} />
        </View>
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  pass: { borderRadius: radius.cardLg, padding: spacing['6'], minHeight: 180, justifyContent: 'flex-end' },
  passLabel: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.onPrimary },
  passName: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.onPrimary, marginTop: spacing['1'] },
  tier: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['5'],
    gap: spacing['2'],
  },
  tierTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing['1'] },
  tierName: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  price: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.accent },
  include: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  includeText: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  cta: { marginTop: spacing['3'] },
});

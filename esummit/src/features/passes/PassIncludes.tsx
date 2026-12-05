/** "Your pass includes" — perks in a 2-column grid with Lavender check marks. */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, fontFamily, fontSize, radius, spacing } from '../../theme';

export function PassIncludes({ items }: { items: string[] }): React.JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        Your pass includes
      </Text>
      <View style={styles.grid}>
        {items.map((item) => (
          <View key={item} style={styles.cell}>
            <View style={styles.tick}>
              <Check size={12} color={colors.onAccent} strokeWidth={3} />
            </View>
            <Text style={styles.text}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['5'],
    gap: spacing['4'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize.lg, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing['3'] },
  // Two columns; the 4% left over is the gutter.
  cell: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing['2'],
  },
  tick: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  text: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});

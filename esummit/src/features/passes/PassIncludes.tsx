/** "Your pass includes": a section header and a surface list with bare lavender checks. */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { SectionHeader } from '../../components';
import { colors, fontFamily, iconStroke, radius } from '../../theme';

/** Row padding + icon + gap: dividers start under the text. */
const INSET = 16 + 18 + 12;

export function PassIncludes({ items }: { items: string[] }): React.JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <View>
      <SectionHeader title="Your pass includes" />
      <View style={styles.list}>
        {items.map((item, i) => (
          <View key={item} style={styles.row}>
            {i < items.length - 1 ? <View pointerEvents="none" style={styles.divider} /> : null}
            <Check size={18} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.text}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingVertical: 12, paddingHorizontal: 16 },
  divider: { position: 'absolute', left: INSET, right: 0, bottom: 0, height: 1, backgroundColor: colors.divider },
  text: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colors.text },
});

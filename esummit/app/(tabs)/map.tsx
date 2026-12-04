/**
 * Map — /map (PLACEHOLDER LAYOUT: replaced when the Map screen spec arrives)
 * `?venue=<venueId>` (from Event detail → "Open in map") focuses that venue:
 * it is listed first and highlighted.
 */

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { TabScreen } from '../../src/components';
import { venues } from '../../src/data/placeholder';
import { colors, fontFamily, fontSize, radius, spacing } from '../../src/theme';

export default function MapScreen(): React.JSX.Element {
  const { venue: focusedId } = useLocalSearchParams<{ venue?: string }>();
  const ordered = useMemo(
    () => [...venues].sort((a, b) => Number(b.id === focusedId) - Number(a.id === focusedId)),
    [focusedId],
  );

  return (
    <TabScreen contentStyle={styles.content}>
      <Text style={styles.title}>Campus map</Text>
      {ordered.map((v) => (
        <View
          key={v.id}
          style={[styles.row, v.id === focusedId && styles.rowFocused]}
          accessibilityState={{ selected: v.id === focusedId }}
        >
          <View style={styles.pin}>
            <MapPin size={18} color={colors.onPrimary} strokeWidth={2} />
          </View>
          <Text style={styles.name}>{v.name}</Text>
        </View>
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['3'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text, marginBottom: spacing['2'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
  rowFocused: { borderColor: colors.primary, borderWidth: 2 },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text },
});

/**
 * SectionHeader — a section title (Big Shoulders 700, 26) with an optional
 * right link ("See all", "Schedule": lilac, 44px hit area) and an optional
 * one-line note under it.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontFamily, minTouchTarget, spacing, typography } from '../theme';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  note?: string;
}

export function SectionHeader({ title, actionLabel, onActionPress, note }: SectionHeaderProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {actionLabel && onActionPress ? (
          <Pressable
            onPress={onActionPress}
            accessibilityRole="link"
            accessibilityLabel={`${actionLabel}: ${title}`}
            hitSlop={8}
            style={styles.action}
          >
            <Text style={styles.actionLabel}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {note ? (
        <Text style={styles.note} numberOfLines={1}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing['3'] },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['3'] },
  title: { ...typography.sectionTitle, color: colors.text, flexShrink: 1 },
  action: { minHeight: minTouchTarget, justifyContent: 'center', paddingLeft: spacing['3'] },
  actionLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
  note: { ...typography.secondary, color: colors.textSecondary, marginTop: 2 },
});

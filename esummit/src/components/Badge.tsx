/**
 * Badge — small non-interactive label (category, status, count).
 *   accent   Lavender fill, black text (default: tags, categories)
 *   primary  Rebecca Purple fill, white text (pass tier on Profile)
 *   success  Mint fill, black text (LIVE / Active)
 *   danger   Rose fill, black text
 *   neutral  surfaceAlt fill, muted text (secondary info, e.g. "Sold out")
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontFamily, fontSize, radius, spacing } from '../theme';

export type BadgeTone = 'accent' | 'primary' | 'success' | 'danger' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const tones: Record<BadgeTone, { bg: string; fg: string }> = {
  accent: { bg: colors.accent, fg: colors.onAccent },
  primary: { bg: colors.primary, fg: colors.onPrimary },
  success: { bg: colors.success, fg: colors.onAccent },
  danger: { bg: colors.danger, fg: colors.onAccent },
  neutral: { bg: colors.surfaceAlt, fg: colors.textMuted },
};

export function Badge({ label, tone = 'accent', icon, style }: BadgeProps) {
  const t = tones[tone];
  return (
    <View style={[styles.base, { backgroundColor: t.bg }, style]}>
      {icon}
      <Text style={[styles.label, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing['1'],
    paddingHorizontal: 10,
    paddingVertical: spacing['1'],
    borderRadius: radius.pill,
  },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.xs },
});

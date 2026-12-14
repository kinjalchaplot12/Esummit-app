/**
 * Badge — small non-interactive label (status, tier, count). Radius 10, sentence case.
 *   accent / primary / neutral  aubergine fill, lavender text
 *   success / danger / warning  that colour as text on a 14% fill of itself
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontFamily, radius, tints } from '../theme';

export type BadgeTone = 'accent' | 'primary' | 'success' | 'danger' | 'warning' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const tones: Record<BadgeTone, { bg: string; fg: string }> = {
  accent: { bg: colors.surfaceRaised, fg: colors.accent },
  primary: { bg: colors.surfaceRaised, fg: colors.accent },
  neutral: { bg: colors.surfaceRaised, fg: colors.textSecondary },
  success: { bg: tints.success, fg: colors.success },
  danger: { bg: tints.danger, fg: colors.danger },
  warning: { bg: tints.warning, fg: colors.warning },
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
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.chip,
  },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 12 },
});

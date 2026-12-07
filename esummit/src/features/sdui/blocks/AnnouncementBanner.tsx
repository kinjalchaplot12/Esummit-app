/**
 * AnnouncementBanner — server-sent notice on Home ("Keynote moved to Hall B").
 * Tone picks the icon and accent colour; optional action link and dismiss (×).
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, fontSize, lineHeight, minTouchTarget, radius, spacing } from '../../../theme';
import { openAction } from '../openAction';
import type { BannerSection } from '../schema';

const tones: Record<BannerSection['tone'], { icon: LucideIcon; color: string }> = {
  info: { icon: Info, color: colors.accent },
  success: { icon: CircleCheck, color: colors.success },
  warning: { icon: TriangleAlert, color: colors.warning },
  danger: { icon: CircleAlert, color: colors.danger },
};

interface Props {
  section: BannerSection;
  onDismiss: (id: string) => void;
}

export function AnnouncementBanner({ section, onDismiss }: Props): React.JSX.Element {
  const { icon: Icon, color } = tones[section.tone];
  const { action } = section;

  return (
    <View style={[styles.card, { borderColor: color }]} accessibilityRole="alert">
      <Icon size={20} color={color} strokeWidth={1.75} style={styles.icon} />
      <View style={styles.body}>
        <Text style={styles.title}>{section.title}</Text>
        {section.message ? <Text style={styles.message}>{section.message}</Text> : null}
        {action ? (
          <Pressable
            onPress={() => openAction(action.url)}
            accessibilityRole="link"
            hitSlop={8}
            style={styles.actionWrap}
          >
            <Text style={[styles.action, { color }]}>{action.label} →</Text>
          </Pressable>
        ) : null}
      </View>
      {section.dismissible ? (
        <Pressable
          onPress={() => onDismiss(section.id)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss announcement"
          style={styles.close}
        >
          <X size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing['3'],
    padding: spacing['4'],
    borderRadius: radius.card,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  icon: { marginTop: 2 },
  body: { flex: 1, gap: spacing['1'] },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.text },
  message: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * lineHeight.normal,
    color: colors.textMuted,
  },
  actionWrap: { alignSelf: 'flex-start', marginTop: spacing['1'] },
  action: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm },
  close: {
    width: minTouchTarget,
    height: minTouchTarget,
    marginTop: -spacing['3'],
    marginRight: -spacing['3'],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

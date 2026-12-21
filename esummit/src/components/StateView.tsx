/**
 * StateView — centred bare icon + title + one line (+ optional soft action) for
 * screens and lists that have nothing to show.
 *   <EmptyState />  nothing matches / nothing saved yet
 *   <ErrorState />  loading failed; "Try again" calls `onRetry`
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { CloudOff, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, iconStroke, spacing, typography } from '../theme';
import { SoftButton } from './SoftButton';

interface StateViewProps {
  icon: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction, style }: StateViewProps) {
  return (
    <View style={[styles.wrap, style]} accessibilityLiveRegion="polite">
      <Icon size={36} color={colors.accent} strokeWidth={iconStroke} />
      <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? <SoftButton label={actionLabel} onPress={onAction} style={styles.action} /> : null}
    </View>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this. Check your connection and try again.',
  onRetry,
  style,
}: {
  title?: string;
  message?: string;
  onRetry: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return <EmptyState icon={CloudOff} title={title} message={message} actionLabel="Try again" onAction={onRetry} style={style} />;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing['10'], paddingHorizontal: spacing['4'], gap: spacing['2'] },
  title: {
    ...typography.sectionTitle,
    // sectionTitle's lineHeight equals its fontSize, which clips descenders (g, y) on Android.
    lineHeight: 34,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing['2'],
  },
  message: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: { marginTop: spacing['3'] },
});

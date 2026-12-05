/**
 * StateView — centred icon + title + message (+ optional action) for lists
 * that have nothing to show.
 *   <EmptyState />  nothing matches / nothing saved yet
 *   <ErrorState />  loading failed; "Try again" calls `onRetry`
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { CloudOff, type LucideIcon } from 'lucide-react-native';
import { colors, fontFamily, fontSize, lineHeight, spacing } from '../theme';
import { Button } from './Button';

interface StateViewProps {
  icon: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'danger';
  style?: StyleProp<ViewStyle>;
}

function StateView({ icon: Icon, title, message, actionLabel, onAction, tone = 'neutral', style }: StateViewProps) {
  return (
    <View style={[styles.wrap, style]} accessibilityLiveRegion="polite">
      <View style={[styles.iconCircle, tone === 'danger' && styles.iconDanger]}>
        <Icon size={28} color={tone === 'danger' ? colors.danger : colors.accent} strokeWidth={1.75} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="outline" size="sm" style={styles.action} />
      ) : null}
    </View>
  );
}

export function EmptyState(props: Omit<StateViewProps, 'tone'>) {
  return <StateView {...props} />;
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
  return (
    <StateView
      icon={CloudOff}
      tone="danger"
      title={title}
      message={message}
      actionLabel="Try again"
      onAction={onRetry}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: spacing['10'],
    paddingHorizontal: spacing['4'],
    gap: spacing['2'],
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2'],
  },
  iconDanger: { backgroundColor: colors.dangerTint },
  title: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: fontSize.lg,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * lineHeight.normal,
    color: colors.textMuted,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: { marginTop: spacing['3'] },
});

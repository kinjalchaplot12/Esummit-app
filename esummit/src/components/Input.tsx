/**
 * Input — single-line text input (radius 14, card fill, primary border on focus) with optional label,
 * leading icon, error and hint. Use for search bars and forms.
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, fontFamily, fontSize, radius, spacing } from '../theme';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  /** Trailing element, e.g. a show/hide password toggle. */
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** Filled search style: surface fill, radius 16, 48 tall, no border, 1.5px lilac ring when focused. */
  filled?: boolean;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  containerStyle,
  filled = false,
  onFocus,
  onBlur,
  ...inputProps
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = filled
    ? focused
      ? colors.accentText
      : colors.transparent
    : error
      ? colors.danger
      : focused
        ? colors.primary
        : colors.cardBorder;

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, filled && styles.filled, { borderColor }]}>
        {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
        <TextInput
          {...inputProps}
          style={styles.input}
          placeholderTextColor={filled ? colors.textTertiary : colors.textMuted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          accessibilityLabel={inputProps.accessibilityLabel ?? label ?? inputProps.placeholder}
          accessibilityHint={error ?? hint}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
      </View>
      {error ? (
        <Text style={[styles.helper, styles.error]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.helper}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  filled: { backgroundColor: colors.surface, borderRadius: radius.input, height: 48, borderWidth: 1.5 },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: spacing['2'],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing['4'],
    height: 50,
  },
  icon: { marginRight: spacing['2'] },
  iconRight: { marginLeft: spacing['2'] },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.text,
    paddingVertical: 0,
  },
  helper: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: spacing['2'],
  },
  error: { color: colors.danger },
});

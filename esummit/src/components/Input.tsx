/**
 * Input — single-line text field (ui-redesign-v2-spec.md §5 "Login").
 *   Form style (default): surface fill, radius 16, 58 tall, no border. The label floats:
 *     in the middle while empty and unfocused, up at the top (smaller) when focused or filled,
 *     over 180ms. The placeholder shows only once the label is up.
 *   `filled` search style: 48 tall, no label, the placeholder always shows.
 *   Focus: 1.5px lilac ring. Error: 1.5px danger ring + the message under the field.
 */

import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, fontFamily, radius } from '../theme';
import { useKeyboardReveal } from './KeyboardScrollView';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  /** Trailing element, e.g. a show/hide password toggle. */
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** Search style: 48 tall, no floating label, the placeholder always visible. */
  filled?: boolean;
}

const FIELD_H = 58;
const SEARCH_H = 48;
const PAD_X = 16;
const ICON_SPACE = 28;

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
  onChangeText,
  ...inputProps
}: InputProps) {
  const reduceMotion = useReducedMotion();
  const reveal = useKeyboardReveal();
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState(Boolean(inputProps.defaultValue));
  const hasValue = inputProps.value !== undefined ? inputProps.value.length > 0 : typed;
  const floating = !filled && Boolean(label);
  const up = focused || hasValue;

  const lift = useSharedValue(up ? 1 : 0);
  useEffect(() => {
    lift.value = reduceMotion ? (up ? 1 : 0) : withTiming(up ? 1 : 0, { duration: 180 });
  }, [up, lift, reduceMotion]);

  const labelStyle = useAnimatedStyle(() => ({
    top: interpolate(lift.value, [0, 1], [(FIELD_H - 20) / 2, 9]),
    fontSize: interpolate(lift.value, [0, 1], [15, 11.5]),
    lineHeight: interpolate(lift.value, [0, 1], [20, 14]),
  }));

  const borderColor = error ? colors.danger : focused ? colors.accentText : colors.transparent;

  return (
    <View style={containerStyle}>
      <View style={[styles.field, { height: filled ? SEARCH_H : FIELD_H, borderColor }]}>
        {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
        {floating ? (
          <Animated.Text
            pointerEvents="none"
            numberOfLines={1}
            style={[
              styles.label,
              { left: PAD_X + (leftIcon ? ICON_SPACE : 0) },
              up ? styles.labelUp : null,
              { color: error ? colors.danger : focused ? colors.accentText : colors.textTertiary },
              labelStyle,
            ]}
          >
            {label}
          </Animated.Text>
        ) : null}
        <TextInput
          {...inputProps}
          placeholder={floating && !up ? undefined : inputProps.placeholder}
          style={[styles.input, floating && styles.inputUnderLabel]}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.accentText}
          cursorColor={colors.accentText}
          accessibilityLabel={inputProps.accessibilityLabel ?? label ?? inputProps.placeholder}
          accessibilityHint={error ?? hint}
          onChangeText={(t) => {
            setTyped(t.length > 0);
            onChangeText?.(t);
          }}
          onFocus={(e) => {
            setFocused(true);
            reveal?.(); // inside a KeyboardScrollView: scroll this field above the keyboard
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
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.input,
    borderWidth: 1.5,
    paddingHorizontal: PAD_X - 1.5,
  },
  label: { position: 'absolute', right: PAD_X, fontFamily: fontFamily.bodyMedium },
  labelUp: { fontFamily: fontFamily.bodySemiBold },
  icon: { width: ICON_SPACE, justifyContent: 'center' },
  iconRight: { marginLeft: 8 },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  inputUnderLabel: { paddingTop: 18 },
  helper: { fontFamily: fontFamily.bodyMedium, fontSize: 12.5, lineHeight: 17, color: colors.textTertiary, marginTop: 6 },
  error: { color: colors.danger },
});

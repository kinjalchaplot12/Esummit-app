/** Checkbox — square tick box with a wrapping label (consents, confirmations). */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, fontFamily, fontSize, lineHeight, radius, spacing } from '../theme';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  error?: string;
}

export function Checkbox({ checked, onChange, label, error }: CheckboxProps) {
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        hitSlop={6}
        style={styles.row}
      >
        <View style={[styles.box, checked && styles.boxOn, !!error && !checked && styles.boxError]}>
          {checked ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing['1'] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing['3'] },
  box: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: radius.sm / 2,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxError: { borderColor: colors.danger },
  label: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * lineHeight.normal,
    color: colors.text,
  },
  error: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.danger, marginLeft: 34 },
});

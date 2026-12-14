/** Checkbox — 22px tick box with a wrapping label: raised when off, tactile purple with a check when on. */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check } from 'lucide-react-native';
import { colors, fontFamily, iconStrokeActive, spacing, tactile } from '../theme';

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
        hitSlop={11}
        style={styles.row}
      >
        <View style={[styles.box, !!error && !checked && styles.boxError]}>
          {checked ? (
            <LinearGradient colors={tactile.gradient} locations={tactile.locations} style={styles.fill}>
              <Check size={14} color={colors.text} strokeWidth={iconStrokeActive} />
            </LinearGradient>
          ) : null}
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
    borderRadius: 7,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  boxError: { borderWidth: 1.5, borderColor: colors.danger },
  label: { flex: 1, fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.text },
  error: { fontFamily: fontFamily.bodyMedium, fontSize: 12.5, color: colors.danger, marginLeft: 34 },
});

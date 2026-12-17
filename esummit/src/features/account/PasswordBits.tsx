/**
 * Small pieces shared by password forms: the show / hide eye and the live password
 * rules (8+ characters, lowercase, uppercase, number, passwords match), as on sign-up.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Circle, Eye, EyeOff } from 'lucide-react-native';
import { PASSWORD_RULES } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, spacing } from '../../theme';

export function PasswordEye({ shown, onToggle }: { shown: boolean; onToggle: () => void }): React.JSX.Element {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={13}
      accessibilityRole="button"
      accessibilityLabel={shown ? 'Hide password' : 'Show password'}
    >
      {shown ? (
        <EyeOff size={20} color={colors.textSecondary} strokeWidth={iconStroke} />
      ) : (
        <Eye size={20} color={colors.textSecondary} strokeWidth={iconStroke} />
      )}
    </Pressable>
  );
}

export function PasswordRules({ password, confirm }: { password: string; confirm: string }): React.JSX.Element {
  const rules = [
    ...PASSWORD_RULES,
    { label: 'Passwords match', test: (pw: string) => pw.length > 0 && pw === confirm },
  ];
  return (
    <View style={styles.rules} accessibilityLabel="Password rules">
      {rules.map((r) => {
        const met = r.test(password);
        return (
          <View key={r.label} style={styles.rule} accessible accessibilityLabel={`${r.label}${met ? ', done' : ''}`}>
            {met ? (
              <Check size={16} color={colors.success} strokeWidth={iconStroke} />
            ) : (
              <Circle size={16} color={colors.textTertiary} strokeWidth={iconStroke} />
            )}
            <Text style={[styles.ruleText, met && styles.ruleMet]}>{r.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rules: { gap: 6, paddingHorizontal: 2 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  ruleText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  ruleMet: { color: colors.success },
});

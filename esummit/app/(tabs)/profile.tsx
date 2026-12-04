/**
 * Profile — /profile (PLACEHOLDER LAYOUT: replaced when the Profile screen spec arrives)
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LogOut, ScanLine } from 'lucide-react-native';
import { Button, TabScreen } from '../../src/components';
import { useAuthStore, selectHasScanner, selectUser } from '../../src/store/authStore';
import { colors, fontFamily, fontSize, minTouchTarget, radius, spacing } from '../../src/theme';

export default function ProfileScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const hasScanner = useAuthStore(selectHasScanner);
  const logout = useAuthStore((s) => s.logout);

  return (
    <TabScreen contentStyle={styles.content}>
      <Text style={styles.title}>Profile</Text>

      {user ? (
        <>
          <View style={styles.card}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.muted}>{user.email}</Text>
          </View>
          {hasScanner ? (
            <Button
              label="Open scanner"
              variant="outline"
              leftIcon={<ScanLine size={18} color={colors.text} />}
              onPress={() => router.push('/scanner')}
              fullWidth
            />
          ) : null}
          <Pressable onPress={logout} accessibilityRole="button" style={styles.logout}>
            <LogOut size={18} color={colors.danger} strokeWidth={2} />
            <Text style={styles.logoutLabel}>Log out</Text>
          </Pressable>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.name}>You are browsing as a guest</Text>
          <Text style={styles.muted}>Log in to register for events and see your pass.</Text>
          <Button label="Login" onPress={() => router.push('/(auth)/login')} fullWidth style={styles.cta} />
        </View>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['5'],
    gap: spacing['1'],
  },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.lg, color: colors.text },
  muted: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  cta: { marginTop: spacing['4'] },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['2'],
    minHeight: minTouchTarget,
  },
  logoutLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.base, color: colors.danger },
});

/**
 * Header — top bar on the main tabs.
 * LEFT:  "Login" pill when logged out; lavender initials avatar + "Hi, <first name>" when logged in.
 * RIGHT: the E-Summit ’27 logo.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore, selectUser } from '../store/authStore';
import { initials } from '../lib/format';
import { colors, fontFamily, fontSize, minTouchTarget, screenPadding, spacing } from '../theme';
import { SoftButton } from './SoftButton';
import { LogoBox } from './LogoBox';
import { PressableScale } from './PressableScale';

export function Header() {
  const user = useAuthStore(selectUser);

  return (
    <View style={styles.bar}>
      {user ? (
        <PressableScale
          onPress={() => router.push('/(tabs)/profile')}
          accessibilityRole="button"
          accessibilityLabel={`Signed in as ${user.name}. Open profile`}
          style={styles.user}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.name) || '?'}</Text>
          </View>
          <Text style={styles.hello} numberOfLines={1}>
            Hi, <Text style={styles.name}>{user.name.split(' ')[0]}</Text>
          </Text>
        </PressableScale>
      ) : (
        <SoftButton label="Log in" onPress={() => router.push('/(auth)/login')} />
      )}

      <LogoBox />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingTop: spacing['2'],
    paddingBottom: spacing['4'],
    minHeight: minTouchTarget,
  },
  user: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], flexShrink: 1 },
  avatar: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.bodyBold, fontSize: fontSize.base, color: colors.onAccent },
  hello: { flexShrink: 1, fontFamily: fontFamily.body, fontSize: fontSize.md, color: colors.textSecondary },
  name: { fontFamily: fontFamily.bodySemiBold, color: colors.text },
});

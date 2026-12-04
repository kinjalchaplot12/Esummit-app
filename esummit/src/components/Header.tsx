/**
 * Header — top bar on the main tabs.
 * LEFT:  "Login" pill when logged out; Lavender avatar + first name when logged in.
 * RIGHT: summit logo inside a white rounded box.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore, selectUser } from '../store/authStore';
import { initials } from '../lib/format';
import { colors, fontFamily, fontSize, minTouchTarget, screenPadding, spacing } from '../theme';
import { Button } from './Button';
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
          <View style={styles.userText}>
            <Text style={styles.hello}>Hello,</Text>
            <Text style={styles.name} numberOfLines={1}>
              {user.name.split(' ')[0]}
            </Text>
          </View>
        </PressableScale>
      ) : (
        <Button label="Login" size="sm" onPress={() => router.push('/(auth)/login')} />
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
  avatarText: { fontFamily: fontFamily.heading, fontSize: fontSize.base, color: colors.onAccent },
  userText: { flexShrink: 1 },
  hello: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.md, color: colors.text },
});

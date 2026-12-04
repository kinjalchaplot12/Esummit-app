/**
 * Header — top bar on the main tabs.
 * LEFT:  "Login" pill when logged out; Lavender avatar + first name when logged in.
 * RIGHT: summit logo inside a white rounded box.
 */

import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore, selectUser } from '../store/authStore';
import { summit } from '../data/placeholder';
import { initials } from '../lib/format';
import { colors, fontFamily, fontSize, minTouchTarget, radius, screenPadding, spacing } from '../theme';
import { Button } from './Button';

export function Header() {
  const user = useAuthStore(selectUser);

  return (
    <View style={styles.bar}>
      {user ? (
        <Pressable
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
        </Pressable>
      ) : (
        <Button label="Login" size="sm" onPress={() => router.push('/(auth)/login')} />
      )}

      <View style={styles.logoBox}>
        <Image
          source={summit.logo}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel={`${summit.name} logo`}
        />
      </View>
    </View>
  );
}

const LOGO_BOX = 44;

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
  logoBox: {
    width: LOGO_BOX,
    height: LOGO_BOX,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  logo: { width: '100%', height: '100%' },
});

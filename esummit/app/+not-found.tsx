/**
 * 404 Not Found screen — fallback for unmatched Expo Router URLs.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Stack, router } from 'expo-router';
import { Screen, Button } from '../src/components';
import { colors, fontFamily, fontSize, radius, spacing } from '../src/theme';
import { HelpCircle } from 'lucide-react-native';

export default function NotFoundScreen(): React.JSX.Element {
  return (
    <>
      <Stack.Screen options={{ title: 'Page Not Found', headerShown: false }} />
      <Screen contentStyle={styles.container}>
        <View style={styles.iconCircle}>
          <HelpCircle size={48} color={colors.textMuted} strokeWidth={1.5} />
        </View>
        <Text style={styles.title}>Screen not found</Text>
        <Text style={styles.body}>
          The link you opened doesn't exist or may have been moved.
        </Text>
        <Button label="Return to Home" onPress={() => router.replace('/(tabs)')} style={styles.button} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['6'],
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['4'],
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    color: colors.text,
  },
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing['2'],
    marginBottom: spacing['6'],
  },
  button: {
    minWidth: 160,
  },
});

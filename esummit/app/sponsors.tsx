/**
 * Sponsors — /sponsors (PLACEHOLDER LAYOUT: replaced when the Sponsors spec arrives)
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '../src/components';
import { colors, fontFamily, fontSize, screenPadding, spacing } from '../src/theme';

export default function SponsorsScreen(): React.JSX.Element {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <Text style={styles.title}>Sponsors</Text>
      </View>
      <Text style={styles.body}>Coming soon.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['2'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text },
  body: { padding: screenPadding, fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
});

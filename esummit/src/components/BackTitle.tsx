/**
 * BackTitle — header for pushed screens (Speakers, Investors, Sponsors):
 * a raised back button, then the big screen title under it (46, or `size` for smaller titles).
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { colors, screenPadding, spacing, typography } from '../theme';
import { IconButton } from './IconButton';

export function BackTitle({
  title,
  fallback = '/(tabs)',
  size,
}: {
  title: string;
  fallback?: Href;
  /** Title size; line height is 1.2× (Big Shoulders is 1.2 em tall, less clips it). Default 46. */
  size?: number;
}): React.JSX.Element {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(fallback));
  return (
    <View style={styles.wrap}>
      <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
      <Text maxFontSizeMultiplier={1.3}
        style={[styles.title, size ? { fontSize: size, lineHeight: Math.round(size * 1.2) } : null]}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: screenPadding, paddingTop: spacing['2'], gap: spacing['3'] },
  title: { ...typography.screenTitle, color: colors.text },
});

/**
 * TitleBar — top bar for tabs that lead with their own title (Events, Campus…):
 * the screen title (Big Shoulders 800, 46) on the left, the logo on the right.
 * Pass it to TabScreen as `header`.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, minTouchTarget, screenPadding, spacing, typography } from '../theme';
import { LogoBox } from './LogoBox';

export function TitleBar({ title }: { title: string }): React.JSX.Element {
  return (
    <View style={styles.bar}>
      <Text
        maxFontSizeMultiplier={1.3}
        style={styles.title}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {title}
      </Text>
      <LogoBox />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing['3'],
    paddingHorizontal: screenPadding,
    paddingTop: spacing['2'],
    paddingBottom: spacing['3'],
    minHeight: minTouchTarget,
  },
  title: { ...typography.screenTitle, color: colors.text, flexShrink: 1 },
});

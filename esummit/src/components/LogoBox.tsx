/** LogoBox — summit logo inside a white rounded box (Header, Onboarding). */

import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { summit } from '../data/placeholder';
import { colors, minTouchTarget, radius } from '../theme';

interface LogoBoxProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function LogoBox({ size = minTouchTarget, style }: LogoBoxProps): React.JSX.Element {
  return (
    <View style={[styles.box, { width: size, height: size }, style]}>
      <Image
        source={summit.logo}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel={`${summit.name} logo`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  logo: { width: '100%', height: '100%' },
});

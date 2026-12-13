/**
 * LogoBox — the E-Summit ’27 logo (Header top-right, Profile, Speakers, Onboarding).
 *
 * The image is wide with a transparent background, so it sits directly on the
 * app's dark background. `size` is its height; the width follows the image.
 */

import React from 'react';
import { Image, StyleSheet, type StyleProp, type ImageStyle } from 'react-native';
import { summit } from '../data/placeholder';
import { minTouchTarget } from '../theme';

/** Width ÷ height of assets/images/esummit-logo.png (1200 × 351). */
const LOGO_ASPECT = 1200 / 351;

interface LogoBoxProps {
  /** Height in points. Default: the minimum touch target (44). */
  size?: number;
  style?: StyleProp<ImageStyle>;
}

export function LogoBox({ size = minTouchTarget, style }: LogoBoxProps): React.JSX.Element {
  return (
    <Image
      source={summit.logo}
      style={[styles.logo, { height: size, width: size * LOGO_ASPECT }, style]}
      resizeMode="contain"
      accessibilityLabel={`${summit.name} logo`}
    />
  );
}

const styles = StyleSheet.create({
  logo: { flexShrink: 0 },
});

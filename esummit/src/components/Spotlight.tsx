/**
 * Spotlight — a radial light wash from the top centre (orchid → rebecca at 12% →
 * transparent). The only gradient wash in the app: the Home stage and the
 * Login/Onboarding hero. Fills its parent absolutely and ignores touches.
 */

import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, spotlight } from '../theme';

export function Spotlight() {
  const id = useId().replace(/:/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
      <Defs>
        <RadialGradient id={`s${id}`} cx="50%" cy="0%" rx="75%" ry="85%" fx="50%" fy="0%">
          <Stop offset="0" stopColor={spotlight.color} stopOpacity={spotlight.opacity} />
          <Stop offset="0.55" stopColor={colors.primary} stopOpacity={0.12} />
          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#s${id})`} />
    </Svg>
  );
}

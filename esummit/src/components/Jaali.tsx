/**
 * Jaali — the pierced-stone lattice of Jaipur's Hawa Mahal windows, as an
 * 8-point-star grid (ui-redesign-v2-spec.md §1, §3). Used ONLY on the Home stage,
 * the pass ticket and the Login/Onboarding hero.
 * Fills its parent absolutely and ignores touches. `fade` fades it out downward.
 */

import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Mask, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { colors, palette } from '../theme';

export const JAALI_TILE = 36;
const TILE = JAALI_TILE;
export const JAALI_PATH =
   'M11 11h14v14H11z M18 8 L28 18 L18 28 L8 18Z M0 18H8 M28 18H36 M18 0V8 M18 28V36';

export function Jaali({ opacity = 0.07, fade = false }: { opacity?: number; fade?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
      <Defs>
        <Pattern id={`p${id}`} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          <Path d={JAALI_PATH} stroke={colors.accent} strokeWidth={1} fill="none" />
        </Pattern>
        {fade ? (
          <>
            <LinearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={palette.snow} stopOpacity={1} />
              <Stop offset="1" stopColor={palette.snow} stopOpacity={0} />
            </LinearGradient>
            <Mask id={`m${id}`}>
              <Rect width="100%" height="100%" fill={`url(#g${id})`} />
            </Mask>
          </>
        ) : null}
      </Defs>
      <Rect
        width="100%"
        height="100%"
        fill={`url(#p${id})`}
        opacity={opacity}
        mask={fade ? `url(#m${id})` : undefined}
      />
    </Svg>
  );
}

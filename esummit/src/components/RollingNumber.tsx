/**
 * RollingNumber — a 2-digit number whose digits roll up when they change
 * (Home countdown). Each digit is a 0–9 column in a box one line tall; the
 * column slides to the new digit over 280ms. With Reduce Motion on, digits swap.
 * Font scaling is applied here (capped at 1.3x) so the clip box grows with the text.
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type TextStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { fontFamily } from '../theme';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface RollingNumberProps {
  value: number;
  fontSize: number;
  lineHeight: number;
  color: string;
  fontFamily?: string;
}

const MAX_SCALE = 1.3;

export function RollingNumber({ value, fontSize: baseSize, lineHeight: baseLine, color, fontFamily: family = fontFamily.display }: RollingNumberProps) {
  const scale = Math.min(Math.max(useWindowDimensions().fontScale, 1), MAX_SCALE);
  const fontSize = Math.round(baseSize * scale);
  const lineHeight = Math.round(baseLine * scale);
  const text = String(Math.max(0, Math.floor(value))).padStart(2, '0');
  const style: TextStyle = { fontFamily: family, fontSize, lineHeight, height: lineHeight, color, fontVariant: ['tabular-nums'] };
  return (
    <View style={styles.row} accessible accessibilityLabel={String(value)}>
      {text.split('').map((d, i) => (
        <Digit key={i} digit={Number(d)} lineHeight={lineHeight} textStyle={style} />
      ))}
    </View>
  );
}

function Digit({ digit, lineHeight, textStyle }: { digit: number; lineHeight: number; textStyle: TextStyle }) {
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    const target = -digit * lineHeight;
    y.value = reduceMotion ? target : withTiming(target, { duration: 280, easing: Easing.out(Easing.cubic) });
  }, [digit, lineHeight, reduceMotion, y]);

  const colStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }} importantForAccessibility="no-hide-descendants">
      {/* An invisible copy of the widest digit sets the box width. */}
      <Text allowFontScaling={false} style={[textStyle, styles.sizer]}>
        0
      </Text>
      <Animated.View style={[styles.column, colStyle]}>
        {DIGITS.map((d) => (
          <Text key={d} allowFontScaling={false} style={textStyle}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  sizer: { opacity: 0 },
  column: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
});

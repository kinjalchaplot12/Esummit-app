/**
 * ImagePlaceholder — fills its parent when an event has no image:
 * Indigo Ink fill, two faint Lavender circles and a centered image icon.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ImageIcon } from 'lucide-react-native';
import { colors } from '../theme';

interface ImagePlaceholderProps {
  iconSize?: number;
}

export function ImagePlaceholder({ iconSize = 28 }: ImagePlaceholderProps) {
  return (
    <View style={styles.fill} accessible={false}>
      <View style={[styles.circle, styles.circleTop]} />
      <View style={[styles.circle, styles.circleBottom]} />
      <ImageIcon size={iconSize} color={colors.accent} strokeWidth={1.5} style={styles.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circle: { position: 'absolute', borderRadius: 9999, backgroundColor: colors.faintCircle },
  circleTop: { width: '90%', aspectRatio: 1, top: '-35%', right: '-30%' },
  circleBottom: { width: '60%', aspectRatio: 1, bottom: '-20%', left: '-20%' },
  // Nudged up so it sits clear of the card's bottom text block.
  icon: { opacity: 0.6, marginBottom: '25%' },
});

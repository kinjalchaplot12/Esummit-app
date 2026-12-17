/** A creator's photo, or their initials on the brand gradient when photoUrl is null (§16.1). */

import React from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fontFamily, tactile } from '../../theme';
import { initials } from './influencerModel';

export function CreatorAvatar({ name, photoUrl, size = 48 }: { name: string; photoUrl?: string | null; size?: number }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (photoUrl) return <Image source={{ uri: photoUrl }} style={[round, styles.bg]} accessibilityIgnoresInvertColors />;
  return (
    <LinearGradient colors={tactile.gradient} locations={tactile.locations} style={[round, styles.center]}>
      <Text style={[styles.text, { fontSize: Math.round(size * 0.36) }]}>{initials(name)}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.surfaceRaised },
  center: { alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fontFamily.bodySemiBold, color: colors.text },
});

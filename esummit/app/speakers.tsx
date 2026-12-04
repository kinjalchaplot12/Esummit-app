/**
 * Speakers — /speakers (PLACEHOLDER LAYOUT: replaced when the Speakers spec arrives)
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Badge, IconButton } from '../src/components';
import { speakers } from '../src/data/placeholder';
import { initials } from '../src/lib/format';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../src/theme';

export default function SpeakersScreen(): React.JSX.Element {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        <Text style={styles.title}>Speakers</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {speakers.map((s) => (
          <View key={s.id} style={styles.row}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(s.name)}</Text>
            </View>
            <View style={styles.texts}>
              <Text style={styles.name}>{s.name}</Text>
              <Text style={styles.role}>{s.role}</Text>
            </View>
            {s.isKeynote ? <Badge label="Keynote" /> : null}
          </View>
        ))}
      </ScrollView>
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
  content: { padding: screenPadding, gap: spacing['3'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.heading, fontSize: fontSize.base, color: colors.onAccent },
  texts: { flex: 1 },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.md, color: colors.text },
  role: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});

/**
 * Event detail — /event/[id] (PLACEHOLDER LAYOUT: replaced when the Event detail spec arrives)
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Clock, MapPin } from 'lucide-react-native';
import { Badge, Button, IconButton, categoryIcons } from '../../src/components';
import { getEvent } from '../../src/data/placeholder';
import { formatShortDate } from '../../src/lib/format';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../../src/theme';

export default function EventDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = getEvent(id ?? '');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/events'));

  if (!event) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missing}>
          <Text style={styles.title}>Event not found</Text>
          <Button label="Back to events" onPress={goBack} />
        </View>
      </SafeAreaView>
    );
  }

  const Icon = categoryIcons[event.category];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.media}>
          <Icon size={48} color={colors.accent} strokeWidth={1.5} />
        </View>
        <Badge label={event.category} />
        <Text style={styles.title}>{event.name}</Text>
        <View style={styles.meta}>
          <Clock size={16} color={colors.textMuted} />
          <Text style={styles.metaText}>
            {formatShortDate(event.date)} · {event.startTime}–{event.endTime}
          </Text>
        </View>
        <View style={styles.meta}>
          <MapPin size={16} color={colors.textMuted} />
          <Text style={styles.metaText}>{event.venue}</Text>
        </View>
        {event.prizePool ? (
          <View style={styles.prize}>
            <Text style={styles.prizeLabel}>Prize pool</Text>
            <Text style={styles.prizeValue}>{event.prizePool}</Text>
          </View>
        ) : null}
        <Text style={styles.body}>{event.description}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: screenPadding, paddingVertical: spacing['2'] },
  content: { padding: screenPadding, gap: spacing['3'] },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] },
  media: {
    height: 200,
    borderRadius: radius.cardLg,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2'],
  },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  metaText: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  prize: { backgroundColor: colors.accent, borderRadius: radius.card, padding: spacing['4'] },
  prizeLabel: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.onAccent },
  prizeValue: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.onAccent },
  body: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.text, lineHeight: fontSize.base * 1.5 },
});

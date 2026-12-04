/**
 * Home — / (PLACEHOLDER LAYOUT: replaced when the Home screen spec arrives)
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { EventCard, SectionTitle, TabScreen } from '../../src/components';
import { events, summit } from '../../src/data/placeholder';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../../src/theme';

export default function HomeScreen(): React.JSX.Element {
  const dayOne = events.filter((e) => e.day === 1);

  return (
    <TabScreen>
      <View style={styles.hero}>
        <Text style={styles.name}>{summit.name}</Text>
        <Text style={styles.tagline}>{summit.tagline}</Text>
      </View>

      <SectionTitle title="Day 1" actionLabel="See all" onActionPress={() => router.push('/(tabs)/events')} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rail}
        contentContainerStyle={styles.railContent}
      >
        {dayOne.map((e) => (
          <EventCard key={e.id} event={e} size={168} />
        ))}
      </ScrollView>

      <SectionTitle title="Speakers" actionLabel="See all" onActionPress={() => router.push('/speakers')} />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.cardLg,
    padding: spacing['5'],
    marginBottom: spacing['8'],
    gap: spacing['2'],
  },
  name: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.onPrimary },
  tagline: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.onPrimary },
  rail: { marginHorizontal: -screenPadding, marginBottom: spacing['8'] },
  railContent: { paddingHorizontal: screenPadding, gap: spacing['3'] },
});

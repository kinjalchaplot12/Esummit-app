/**
 * Testimonials — /testimonials (GET /testimonials?track=, mobile-api-v1.md §6.4)
 *   Quote cards in the organisers' order: the quote, then name and role.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Quote } from 'lucide-react-native';
import { api } from '../src/api/client';
import { useEventTrack } from '../src/data/queries';
import { ContentScreen } from '../src/features/content/ContentScreen';
import { colors, fontFamily, iconStroke, radius, spacing } from '../src/theme';

export default function TestimonialsScreen(): React.JSX.Element {
  const track = useEventTrack();
  const q = useQuery({
    queryKey: ['testimonials', track],
    queryFn: async () => (await api.listTestimonials(track)).testimonials,
  });
  return (
    <ContentScreen
      title="Testimonials"
      isPending={q.isPending}
      isError={q.isError}
      isEmpty={(q.data ?? []).length === 0}
      refetch={q.refetch}
      empty={{ icon: Quote, title: 'Testimonials coming soon', message: 'What people say about E-Summit will appear here.' }}
    >
      <View style={styles.list}>
        {(q.data ?? []).map((t) => (
          <View key={t.id} style={styles.card}>
            <Quote size={22} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.quote}>{t.quote}</Text>
            <View>
              <Text style={styles.name}>{t.name}</Text>
              {t.role ? <Text style={styles.role}>{t.role}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </ContentScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing['4'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 18, gap: spacing['3'] },
  quote: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24, color: colors.text },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  role: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});

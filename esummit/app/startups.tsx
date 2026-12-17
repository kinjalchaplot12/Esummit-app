/**
 * Startups — /startups (GET /startups, mobile-api-v1.md §12.3)
 *   Approved E-Summit startups, sorted by name: logo (or first letter), name, founders,
 *   description (line breaks kept) and Visit website when there's a link.
 */

import React from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Rocket } from 'lucide-react-native';
import { api } from '../src/api/client';
import { SoftButton } from '../src/components';
import { ContentScreen } from '../src/features/content/ContentScreen';
import { colors, fontFamily, radius, spacing } from '../src/theme';

const LOGO = 52;

export default function StartupsScreen(): React.JSX.Element {
  const q = useQuery({ queryKey: ['startups'], queryFn: async () => (await api.listStartups()).startups });
  return (
    <ContentScreen
      title="Startups"
      isPending={q.isPending}
      isError={q.isError}
      isEmpty={(q.data ?? []).length === 0}
      refetch={q.refetch}
      empty={{ icon: Rocket, title: 'Startups coming soon', message: 'E-Summit startups will appear here once they are announced.' }}
    >
      <View style={styles.list}>
        {(q.data ?? []).map((s) => (
          <View key={s.id} style={styles.card}>
            <View style={styles.top}>
              {s.logoUrl ? (
                <Image source={{ uri: s.logoUrl }} style={styles.logo} resizeMode="contain" />
              ) : (
                <View style={[styles.logo, styles.initial]}>
                  <Text style={styles.initialText}>{s.name.trim().charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.text}>
                <Text style={styles.name}>{s.name}</Text>
                {s.founderNames.length > 0 ? <Text style={styles.founders}>{s.founderNames.join(', ')}</Text> : null}
              </View>
            </View>
            {s.description ? <Text style={styles.description}>{s.description}</Text> : null}
            {s.websiteUrl ? (
              <SoftButton
                label="Visit website"
                trailingIcon={ExternalLink}
                onPress={() => void Linking.openURL(s.websiteUrl as string).catch(() => undefined)}
              />
            ) : null}
          </View>
        ))}
      </View>
    </ContentScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing['4'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 16, gap: spacing['3'] },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  logo: { width: LOGO, height: LOGO, borderRadius: 12, backgroundColor: colors.surfaceRaised },
  initial: { alignItems: 'center', justifyContent: 'center' },
  initialText: { fontFamily: fontFamily.bodySemiBold, fontSize: 22, color: colors.accent },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 17, lineHeight: 23, color: colors.text },
  founders: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  description: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
});

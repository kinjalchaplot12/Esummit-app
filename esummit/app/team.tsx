/**
 * Organising team — /team (GET /team, mobile-api-v1.md §12.4)
 *   Sections in the organisers' order, each with its members: photo (or first letter),
 *   name, role and batch, bio when there is one, LinkedIn. No emails are returned.
 */

import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Linkedin, Users } from 'lucide-react-native';
import { api } from '../src/api/client';
import { ContentScreen } from '../src/features/content/ContentScreen';
import type { OrgTeamMember } from '../src/lib/schemas';
import { colors, fontFamily, iconStroke, radius, spacing } from '../src/theme';

const PHOTO = 52;

export default function TeamScreen(): React.JSX.Element {
  const q = useQuery({ queryKey: ['orgTeam'], queryFn: async () => (await api.getTeam()).sections });
  return (
    <ContentScreen
      title="Organising team"
      isPending={q.isPending}
      isError={q.isError}
      isEmpty={(q.data ?? []).length === 0}
      refetch={q.refetch}
      empty={{ icon: Users, title: 'Team coming soon', message: 'The people organising E-Summit ’27 will appear here.' }}
    >
      <View style={styles.sections}>
        {(q.data ?? []).map((section) => (
          <View key={section.id} style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {section.name}
            </Text>
            <View style={styles.list}>
              {section.members.map((m, i) => (
                <MemberRow key={m.id} member={m} first={i === 0} />
              ))}
            </View>
          </View>
        ))}
      </View>
    </ContentScreen>
  );
}

function MemberRow({ member: m, first }: { member: OrgTeamMember; first: boolean }) {
  const sub = [m.roleTitle, m.batchYear ? `Batch ${m.batchYear}` : null].filter(Boolean).join(', ');
  return (
    <View style={[styles.row, !first && styles.divider]}>
      {m.photoUrl ? (
        <Image source={{ uri: m.photoUrl }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.initial]}>
          <Text style={styles.initialText}>{m.name.trim().charAt(0).toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.text}>
        <Text style={styles.name}>{m.name}</Text>
        {sub ? <Text style={styles.role}>{sub}</Text> : null}
        {m.bio ? <Text style={styles.bio}>{m.bio}</Text> : null}
      </View>
      {m.linkedinUrl ? (
        <Pressable
          onPress={() => void Linking.openURL(m.linkedinUrl as string).catch(() => undefined)}
          hitSlop={10}
          accessibilityRole="link"
          accessibilityLabel={`Open ${m.name}'s LinkedIn`}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Linkedin size={18} color={colors.accent} strokeWidth={iconStroke} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing['6'] },
  section: { gap: spacing['3'] },
  sectionTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, color: colors.text },
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing['3'], padding: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, backgroundColor: colors.surfaceRaised },
  initial: { alignItems: 'center', justifyContent: 'center' },
  initialText: { fontFamily: fontFamily.bodySemiBold, fontSize: 20, color: colors.accent },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  role: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  bio: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, marginTop: 4 },
  link: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
});

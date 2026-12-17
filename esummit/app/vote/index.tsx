/**
 * Vote — /vote (mobile-app-guide.md §9A.1, mobile-api-v1.md §16.2).
 *   Tagline, one plain line about voting (open until / opens on / closed), and when signed in
 *   "You've voted in X of Y categories" with a progress bar. Block note when you can't vote.
 *   One card per category: name, description, up to 4 faces, "N creators", "Your vote: …" or
 *   "Not voted yet"; after results, the top 3 instead. Tap → /vote/{slug}.
 *   How voting works (program.rules, numbered). "Are you a creator? Apply to take part" opens
 *   the Influencer Summit event screen while applications are open.
 *   No categories → "Voting opens soon".
 */

import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Vote } from 'lucide-react-native';
import { api } from '../../src/api/client';
import { BackTitle, EmptyState, ErrorState, Skeleton } from '../../src/components';
import { CreatorAvatar } from '../../src/features/influencer/CreatorAvatar';
import { votingLine } from '../../src/features/influencer/influencerModel';
import { VoteBlockNote } from '../../src/features/influencer/VoteBlockNote';
import type { VoteCategories } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../src/theme';

export default function VoteScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const q = useQuery({ queryKey: ['voteCategories', user?.id ?? 'guest'], queryFn: () => api.getVoteCategories() });
  const { refreshing, onRefresh } = usePullToRefresh(q.refetch);

  let body: React.ReactNode;
  if (q.isPending) {
    body = (
      <View style={styles.gap}>
        <Skeleton height={80} borderRadius={radius.list} />
        <Skeleton height={140} borderRadius={radius.list} />
        <Skeleton height={140} borderRadius={radius.list} />
      </View>
    );
  } else if (q.isError) {
    body = <ErrorState title="Could not load the vote" onRetry={() => void q.refetch()} />;
  } else {
    body = <Overview data={q.data} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accentText}
            colors={[colors.accentText]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <BackTitle title="Vote for creators" size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Overview({ data: d }: { data: VoteCategories }) {
  const { program, me } = d;
  const progress = me.categoryCount > 0 ? Math.min(1, me.votedCount / me.categoryCount) : 0;
  return (
    <View style={styles.gap}>
      {program.tagline ? <Text style={styles.text}>{program.tagline}</Text> : null}
      <Text style={styles.line}>{votingLine(program)}</Text>
      {me.signedIn && me.categoryCount > 0 ? (
        <View style={styles.progress}>
          <Text style={styles.text}>
            You've voted in <Text style={styles.strong}>{me.votedCount}</Text> of{' '}
            <Text style={styles.strong}>{me.categoryCount}</Text> categories
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
      ) : null}
      <VoteBlockNote me={me} />

      {d.categories.length === 0 ? (
        <EmptyState icon={Vote} title="Voting opens soon" message="Creator categories will appear here." />
      ) : (
        d.categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => router.push({ pathname: '/vote/[slug]', params: { slug: c.slug } })}
            accessibilityRole="button"
            accessibilityLabel={`${c.name}. ${c.myVote ? `Your vote: ${c.myVote.displayName}` : 'Not voted yet'}`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardHead}>
              <Text style={[styles.cardTitle, styles.flex]}>{c.name}</Text>
              <ChevronRight size={18} color={colors.chevron} strokeWidth={iconStroke} />
            </View>
            {c.description ? <Text style={styles.text}>{c.description}</Text> : null}
            {program.resultsPublished && c.results?.length ? (
              <View style={styles.results}>
                {c.results.slice(0, 3).map((r) => (
                  <View key={r.influencer.id} style={styles.resultRow}>
                    <Text style={styles.rank}>#{r.rank}</Text>
                    <CreatorAvatar name={r.influencer.displayName} photoUrl={r.influencer.photoUrl} size={28} />
                    <Text style={[styles.resultName, styles.flex]}>{r.influencer.displayName}</Text>
                    <Text style={styles.muted}>
                      {r.votes} {r.votes === 1 ? 'vote' : 'votes'}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <>
                <View style={styles.faces}>
                  {c.preview.slice(0, 4).map((p, i) => (
                    <View key={`${p.displayName}-${i}`} style={i > 0 ? styles.overlap : null}>
                      <CreatorAvatar name={p.displayName} photoUrl={p.photoUrl} size={32} />
                    </View>
                  ))}
                  <Text style={styles.muted}>
                    {c.influencerCount} {c.influencerCount === 1 ? 'creator' : 'creators'}
                  </Text>
                </View>
                <Text style={c.myVote ? styles.voted : styles.muted}>
                  {c.myVote ? `Your vote: ${c.myVote.displayName}` : 'Not voted yet'}
                </Text>
              </>
            )}
          </Pressable>
        ))
      )}

      {program.rules.length ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>How voting works</Text>
          {program.rules.map((r, i) => (
            <View key={r} style={styles.rule}>
              <Text style={styles.ruleNo}>{i + 1}</Text>
              <Text style={[styles.text, styles.flex]}>{r}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {program.applicationsOpen && program.event?.slug ? (
        <Text
          style={styles.link}
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/event/[id]', params: { id: program.event!.slug } })}
        >
          Are you a creator? Apply to take part
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding },
  gap: { gap: spacing['4'] },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  strong: { fontFamily: fontFamily.bodySemiBold, color: colors.text },
  line: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textTertiary },
  voted: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.success },
  progress: { gap: spacing['2'] },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 16, gap: spacing['3'] },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  cardTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 17, lineHeight: 23, color: colors.text },
  faces: { flexDirection: 'row', alignItems: 'center' },
  overlap: { marginLeft: -8 },
  results: { gap: spacing['2'] },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  rank: { width: 28, fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },
  resultName: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.text },
  rule: { flexDirection: 'row', gap: spacing['3'], alignItems: 'flex-start' },
  ruleNo: { width: 18, fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accentText },
  link: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accentText, textDecorationLine: 'underline' },
  pressed: { opacity: 0.85 },
});

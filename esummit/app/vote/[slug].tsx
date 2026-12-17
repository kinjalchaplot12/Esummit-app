/**
 * Vote in one category — /vote/{slug}?i={creatorSlug} (guide §9A.2, API §16.3–16.4).
 *   Category pills (tick when voted) to jump between categories.
 *   One card per creator in the server's order (fair per-person order: never re-sorted):
 *     photo or initials, name, main platform line (opens its url), other platforms as small
 *     links, bio, and: "Your vote" + "Take back my vote" / "Vote instead" / "Vote"; no button
 *     when you can't vote (the note at the top says why); Share (shareUrl).
 *   After a vote: "Next: {category}" (the next one without a vote).
 *   ?i= scrolls to that creator and highlights them (voting links).
 *   After results: rank and votes on each card.
 */

import React, { useRef, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Share2 } from 'lucide-react-native';
import { api } from '../../src/api/client';
import { BackTitle, ErrorState, Skeleton, SoftButton, TactileButton } from '../../src/components';
import { CreatorAvatar } from '../../src/features/influencer/CreatorAvatar';
import { VOTE_HREF, nextUnvoted, platformLine, votingLine } from '../../src/features/influencer/influencerModel';
import { VoteBlockNote } from '../../src/features/influencer/VoteBlockNote';
import { AppApiError, errorMessage } from '../../src/lib/errors';
import type { Creator, VoteCategory } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../src/theme';

export default function VoteCategoryScreen(): React.JSX.Element {
  const { slug, i: highlight } = useLocalSearchParams<{ slug: string; i?: string }>();
  const user = useAuthStore(selectUser);
  const key = ['voteCategory', user?.id ?? 'guest', slug];
  const q = useQuery({ queryKey: key, queryFn: () => api.getVoteCategory(slug) });
  const { refreshing, onRefresh } = usePullToRefresh(q.refetch);
  const scroll = useRef<ScrollView>(null);
  const scrolledTo = useRef<string | null>(null);

  const onCardLayout = (creator: Creator, y: number) => {
    if (highlight && creator.slug === highlight && scrolledTo.current !== highlight) {
      scrolledTo.current = highlight;
      setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 16), animated: true }), 300);
    }
  };

  let body: React.ReactNode;
  if (q.isPending) {
    body = (
      <View style={styles.gap}>
        <Skeleton height={40} borderRadius={20} />
        <Skeleton height={180} borderRadius={radius.list} />
        <Skeleton height={180} borderRadius={radius.list} />
      </View>
    );
  } else if (q.isError) {
    const notFound = q.error instanceof AppApiError && q.error.statusCode === 404;
    body = notFound ? (
      <View style={styles.gap}>
        <Text style={styles.text}>This category isn't in the vote any more.</Text>
        <SoftButton label="All categories" onPress={() => router.replace(VOTE_HREF)} />
      </View>
    ) : (
      <ErrorState title="Could not load this category" onRetry={() => void q.refetch()} />
    );
  } else {
    body = <Category data={q.data} highlight={highlight ?? null} onCardLayout={onCardLayout} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        ref={scroll}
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
        <BackTitle title={q.data?.category.name ?? 'Vote'} size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Category({
  data: d,
  highlight,
  onCardLayout,
}: {
  data: VoteCategory;
  highlight: string | null;
  onCardLayout: (c: Creator, y: number) => void;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justVoted, setJustVoted] = useState(false);
  const next = justVoted ? nextUnvoted(d.categories, d.category.slug) : null;

  const reload = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['voteCategory'] }),
      queryClient.invalidateQueries({ queryKey: ['voteCategories'] }),
      queryClient.invalidateQueries({ queryKey: ['influencerOverview'] }),
      queryClient.invalidateQueries({ queryKey: ['participation'] }),
    ]);

  const act = async (id: string, run: () => Promise<unknown>, voted: boolean) => {
    if (busy) return;
    setBusy(id);
    setError(null);
    try {
      await run();
      setJustVoted(voted);
    } catch (err) {
      setError(errorMessage(err, 'Could not save your vote. Please try again.'));
    } finally {
      await reload().catch(() => undefined);
      setBusy(null);
    }
  };

  return (
    <View style={styles.gap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {d.categories.map((c) => {
          const current = c.slug === d.category.slug;
          return (
            <Pressable
              key={c.slug}
              onPress={() => !current && router.replace({ pathname: '/vote/[slug]', params: { slug: c.slug } })}
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              accessibilityLabel={`${c.name}${c.voted ? ', voted' : ''}`}
              style={[styles.pill, current && styles.pillOn]}
            >
              {c.voted ? <Check size={14} color={current ? colors.onAccent : colors.success} strokeWidth={iconStroke} /> : null}
              <Text style={[styles.pillText, current && styles.pillTextOn]}>{c.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {d.category.description ? <Text style={styles.text}>{d.category.description}</Text> : null}
      <Text style={styles.line}>{votingLine(d.program)}</Text>
      <VoteBlockNote me={d.me} />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {next ? (
        <TactileButton
          label={`Next: ${next.name}`}
          fullWidth
          onPress={() => router.replace({ pathname: '/vote/[slug]', params: { slug: next.slug } })}
        />
      ) : null}

      {d.influencers.map((c) => {
        const mine = d.myVote === c.id;
        return (
          <View
            key={c.id}
            onLayout={(e) => onCardLayout(c, e.nativeEvent.layout.y)}
            style={[styles.card, (mine || highlight === c.slug) && styles.cardOn]}
          >
            <View style={styles.head}>
              <CreatorAvatar name={c.displayName} photoUrl={c.photoUrl} size={56} />
              <View style={styles.flex}>
                {mine ? <Text style={styles.tag}>Your vote</Text> : null}
                <Text style={styles.name}>{c.displayName}</Text>
                {c.platforms[0] ? (
                  <Text
                    style={styles.main}
                    onPress={c.platforms[0].url ? () => void Linking.openURL(c.platforms[0].url as string).catch(() => undefined) : undefined}
                    accessibilityRole={c.platforms[0].url ? 'link' : 'text'}
                  >
                    {platformLine(c.platforms[0])}
                  </Text>
                ) : null}
              </View>
              {d.program.resultsPublished && c.rank != null ? (
                <View style={styles.rankBox}>
                  <Text style={styles.rank}>#{c.rank}</Text>
                  <Text style={styles.muted}>{c.votes ?? 0} votes</Text>
                </View>
              ) : null}
            </View>
            {c.platforms.length > 1 ? (
              <View style={styles.others}>
                {c.platforms.slice(1).map((p, i) => (
                  <Text
                    key={`${p.platform}-${i}`}
                    style={styles.other}
                    onPress={p.url ? () => void Linking.openURL(p.url as string).catch(() => undefined) : undefined}
                    accessibilityRole={p.url ? 'link' : 'text'}
                  >
                    {p.label ?? p.name ?? p.platform}
                  </Text>
                ))}
              </View>
            ) : null}
            {c.bio ? <Text style={styles.text}>{c.bio}</Text> : null}
            <View style={styles.actions}>
              {d.me.canVote ? (
                mine ? (
                  <>
                    <View style={styles.votedRow}>
                      <Check size={16} color={colors.success} strokeWidth={iconStroke} />
                      <Text style={styles.voted}>Voted</Text>
                    </View>
                    <SoftButton
                      label={busy === c.id ? 'Taking back…' : 'Take back my vote'}
                      disabled={!!busy}
                      onPress={() => void act(c.id, () => api.takeBackVote(d.category.slug), false)}
                    />
                  </>
                ) : (
                  <SoftButton
                    label={busy === c.id ? 'Voting…' : d.myVote ? 'Vote instead' : 'Vote'}
                    disabled={!!busy}
                    onPress={() => void act(c.id, () => api.vote(c.id), true)}
                  />
                )
              ) : null}
              {c.shareUrl ? (
                <SoftButton
                  label="Share"
                  icon={Share2}
                  onPress={() => void Share.share({ message: c.shareUrl as string }).catch(() => undefined)}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding },
  gap: { gap: spacing['4'] },
  pills: { gap: spacing['2'], paddingRight: spacing['4'] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  pillOn: { backgroundColor: colors.accent },
  pillText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.text },
  pillTextOn: { color: colors.onAccent },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  line: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontFamily: fontFamily.body, fontSize: 12, color: colors.textTertiary },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.list,
    padding: 16,
    gap: spacing['3'],
    borderWidth: 1,
    borderColor: colors.transparent,
  },
  cardOn: { borderColor: colors.accent },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  tag: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.success },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 17, lineHeight: 23, color: colors.text },
  main: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.accentText },
  rankBox: { alignItems: 'flex-end' },
  rank: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, color: colors.accentText },
  others: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['3'] },
  other: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.accentText, textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing['2'] },
  votedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: spacing['2'] },
  voted: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.success },
});

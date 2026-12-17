/**
 * CA leaderboard — /leaderboard (GET /ambassadors/leaderboard, mobile-api-v1.md §14.4).
 * Approved CAs only. Rank, name, college and tier; never anyone's numbers. The user's own
 * row is highlighted and the top-N rows are marked "Top N".
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Trophy } from 'lucide-react-native';
import { api } from '../src/api/client';
import { ContentScreen } from '../src/features/content/ContentScreen';
import { colors, fontFamily, radius, spacing } from '../src/theme';

export default function LeaderboardScreen(): React.JSX.Element {
  const q = useQuery({ queryKey: ['caLeaderboard'], queryFn: () => api.getLeaderboard(), retry: false });
  const top = q.data?.topCount ?? 5;
  return (
    <ContentScreen
      title="Leaderboard"
      isPending={q.isPending}
      isError={q.isError}
      isEmpty={(q.data?.rows ?? []).length === 0}
      refetch={q.refetch}
      empty={{ icon: Trophy, title: 'No ranks yet', message: 'Ranks appear once ambassadors start bringing people in.' }}
    >
      <View style={styles.list}>
        {(q.data?.rows ?? []).map((r, i) => (
          <View key={`${r.rank}-${r.name}-${i}`} style={[styles.row, i > 0 && styles.divider, r.isMe && styles.me]}>
            <Text style={styles.rank}>#{r.rank}</Text>
            <View style={styles.text}>
              <Text style={styles.name}>
                {r.name}
                {r.isMe ? ' (you)' : ''}
              </Text>
              {r.college || r.tier ? (
                <Text style={styles.sub}>{[r.college, r.tier].filter(Boolean).join(', ')}</Text>
              ) : null}
            </View>
            {r.inTopCount ? <Text style={styles.top}>Top {top}</Text> : null}
          </View>
        ))}
      </View>
    </ContentScreen>
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: 16, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  me: { backgroundColor: colors.surfaceRaised },
  rank: { width: 44, fontFamily: fontFamily.bodySemiBold, fontSize: 16, color: colors.accentText },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  sub: { fontFamily: fontFamily.body, fontSize: 13, color: colors.textSecondary },
  top: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.success },
});

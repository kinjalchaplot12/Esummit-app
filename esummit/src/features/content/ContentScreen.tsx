/**
 * Frame for the simple site-content screens (Gallery, Testimonials, Startups, Organising
 * team): back button + big title, pull to refresh, and the loading / error / empty states.
 * Empty means "not announced yet" (guide §6): an EmptyState, never placeholder content.
 */

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { BackTitle, EmptyState, ErrorState, Skeleton } from '../../components';
import { usePullToRefresh } from '../../lib/usePullToRefresh';
import { colors, screenPadding, spacing } from '../../theme';

interface Props {
  title: string;
  isPending: boolean;
  isError: boolean;
  isEmpty: boolean;
  refetch: () => Promise<unknown>;
  empty: { icon: LucideIcon; title: string; message: string };
  children?: React.ReactNode;
}

export function ContentScreen({ title, isPending, isError, isEmpty, refetch, empty, children }: Props): React.JSX.Element {
  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  let body: React.ReactNode;
  if (isPending) {
    body = (
      <View style={styles.gap} accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
        <Skeleton height={120} borderRadius={20} />
        <Skeleton height={120} borderRadius={20} />
        <Skeleton height={120} borderRadius={20} />
      </View>
    );
  } else if (isError) {
    body = <ErrorState title={`Could not load ${title.toLowerCase()}`} onRetry={() => void refetch()} />;
  } else if (isEmpty) {
    body = (
      <View style={styles.empty}>
        <EmptyState icon={empty.icon} title={empty.title} message={empty.message} />
      </View>
    );
  } else {
    body = children;
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
        <BackTitle title={title} size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { flex: 1, paddingHorizontal: screenPadding },
  gap: { gap: spacing['4'] },
  empty: { flex: 1, justifyContent: 'center' },
});

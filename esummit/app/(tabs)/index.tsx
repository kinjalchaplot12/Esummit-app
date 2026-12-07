/**
 * Home — /
 *   Header (Login / avatar left, logo right — from TabScreen)
 *   Sections are driven by server data (src/features/sdui/derive.ts):
 *     Welcome → [Complete profile banner] → Countdown (until the summit starts) →
 *     [Registrations open] → [Buy your pass] → [Vote for creators] → Quick links → Happening now
 *   Bracketed sections appear only when the API data calls for them.
 *   Pull-to-refresh reloads events, passes and the vote status.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { TabScreen } from '../../src/components';
import { HomeSections } from '../../src/features/sdui/HomeSections';
import { useHomeLayout } from '../../src/features/sdui/useHomeLayout';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { spacing } from '../../src/theme';

export default function HomeScreen(): React.JSX.Element {
  const { sections, dismiss, refetch } = useHomeLayout();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  return (
    <TabScreen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <HomeSections sections={sections} onDismiss={dismiss} />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['8'] },
});

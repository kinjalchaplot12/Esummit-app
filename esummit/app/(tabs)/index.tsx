/**
 * Home — /
 *   Sections are driven by server data (src/features/sdui/derive.ts):
 *     Stage (header, welcome text, countdown until the summit starts) →
 *     [Complete profile banner] → [Up next for you] → [Investors] → [Speakers] →
 *     [Sponsors] → [Vote for creators] → [Events: two poster cards + See all]
 *   The stage runs behind the status bar; content scrolls under the glass tab bar.
 *   Bracketed sections appear only when the API data calls for them.
 *   Pull-to-refresh reloads events and the vote status.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { TabScreen } from '../../src/components';
import { HomeSections } from '../../src/features/sdui/HomeSections';
import { useHomeLayout } from '../../src/features/sdui/useHomeLayout';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';

export default function HomeScreen(): React.JSX.Element {
  const { sections, dismiss, refetch } = useHomeLayout();
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  return (
    <TabScreen edgeToEdge contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <HomeSections sections={sections} onDismiss={dismiss} />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  /** 28px between sections; the stage starts at the very top. */
  content: { gap: 28 },
});

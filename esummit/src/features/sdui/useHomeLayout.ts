/**
 * useHomeLayout — the Home screen's section list, built from real API data
 * (see ./derive.ts). Each source loads on its own; while one is loading or
 * fails, its section is simply left out, so Home never blanks.
 */

import { useCallback, useMemo, useState } from 'react';
import { useEventsQuery, useInfluencerOverviewQuery, useMyPassesQuery } from '../../data/queries';
import { useNow } from '../../lib/useNow';
import { useAuthStore } from '../../store/authStore';
import { buildHomeLayout } from './derive';
import { visibleSections } from './layout';
import type { HomeSection } from './schema';

/** Re-check visibility windows once a minute. */
const VISIBILITY_TICK_MS = 60_000;

export function useHomeLayout(): {
  sections: HomeSection[];
  dismiss: (id: string) => void;
  refetch: () => Promise<unknown>;
} {
  const user = useAuthStore((s) => s.user);
  const events = useEventsQuery();
  const passes = useMyPassesQuery();
  const influencer = useInfluencerOverviewQuery();

  const layout = useMemo(
    () =>
      buildHomeLayout({
        signedIn: !!user,
        onboardingCompleted: user ? user.onboardingCompleted : null,
        events: events.data,
        passes: passes.data,
        influencer: influencer.data,
      }),
    [user, events.data, passes.data, influencer.data],
  );

  // Dismissed banners stay hidden for this app session.
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const dismiss = useCallback((id: string) => setDismissed((prev) => new Set(prev).add(id)), []);

  const { refetch: refetchEvents } = events;
  const { refetch: refetchPasses } = passes;
  const { refetch: refetchInfluencer } = influencer;
  const refetch = useCallback(
    () => Promise.all([refetchEvents(), user ? refetchPasses() : null, refetchInfluencer()]),
    [refetchEvents, refetchPasses, refetchInfluencer, user],
  );

  const now = useNow(VISIBILITY_TICK_MS);
  return { sections: visibleSections(layout.sections, now, dismissed), dismiss, refetch };
}

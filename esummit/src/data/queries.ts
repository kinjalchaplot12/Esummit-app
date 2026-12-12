/**
 * Server data through React Query: every screen gets loading, error, retry and
 * pull-to-refresh behaviour for free.
 *
 * Events, participation, passes and the vote overview come from Mobile API v1.
 * Speakers still use placeholder content (not wired yet).
 *
 * Query keys include the signed-in user's id, so signing in or out reloads the
 * personalised fields (isRegistered, team, eligible) instead of showing stale ones.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, type EventTrack } from '../api/client';
import { toAppEvent, type AppEvent } from '../features/events/model';
import { selectUser, useAuthStore } from '../store/authStore';
import { pastSpeakers, speakers } from './placeholder';
import type { PastSpeaker, Speaker } from './types';

/** Simulated network latency for placeholder data. */
const PLACEHOLDER_LATENCY_MS = 450;

function resolveLater<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), PLACEHOLDER_LATENCY_MS));
}

export const queryKeys = {
  events: (who: string, track: EventTrack) => ['events', who, track] as const,
  event: (who: string, slug: string) => ['event', who, slug] as const,
  participation: (who: string, slug: string) => ['participation', who, slug] as const,
  myPasses: (who: string) => ['myPasses', who] as const,
  influencerOverview: (who: string) => ['influencerOverview', who] as const,
  speakers: ['speakers'] as const,
  pastSpeakers: ['speakers', 'past'] as const,
  locations: ['locations'] as const,
};

/** Cache identity: the user's id, or "guest". */
function useWho(): string {
  return useAuthStore((s) => s.user?.id ?? 'guest');
}

/**
 * Main summit or School Track (mobile-app-guide.md §2): school students see
 * the School Track first; everyone else, and signed-out visitors, the main site.
 */
export function useEventTrack(): EventTrack {
  return useAuthStore((s) => (s.user?.profession === 'SCHOOL_STUDENT' ? 'schools' : 'main'));
}

export function useEventsQuery() {
  const who = useWho();
  const track = useEventTrack();
  return useQuery<AppEvent[]>({
    queryKey: queryKeys.events(who, track),
    queryFn: async () => (await api.listAllEvents(track)).map(toAppEvent),
  });
}

export function useEventQuery(slug: string) {
  const who = useWho();
  return useQuery({
    queryKey: queryKeys.event(who, slug),
    queryFn: async () => {
      const e = await api.getEvent(slug);
      return { event: toAppEvent(e), documents: e.documents };
    },
    enabled: !!slug,
  });
}

export function useParticipationQuery(slug: string) {
  const who = useWho();
  return useQuery({
    queryKey: queryKeys.participation(who, slug),
    queryFn: () => api.getParticipation(slug),
    enabled: !!slug,
    staleTime: 0, // the action area must reflect the latest state
  });
}

/** Home: "Buy your pass" when the signed-in user has no active pass (§12.6). */
export function useMyPassesQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: queryKeys.myPasses(user?.id ?? 'guest'),
    queryFn: () => api.getMyPasses(),
    enabled: !!user,
  });
}

/** Home: "Vote for creators" while voting is open (§16.8). */
export function useInfluencerOverviewQuery() {
  const who = useWho();
  return useQuery({
    queryKey: queryKeys.influencerOverview(who),
    queryFn: () => api.getInfluencerOverview(),
    retry: 1,
  });
}

/** Map tab: campus places from GET /locations (§6.5). The server caches up to 5 minutes. */
export function useLocationsQuery() {
  return useQuery({
    queryKey: queryKeys.locations,
    queryFn: async () => (await api.listLocations()).locations,
  });
}

/** After any registration or team action: reload the event, its participation and the lists. */
export function useInvalidateEvent() {
  const queryClient = useQueryClient();
  return useCallback(
    (slug: string) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participation'] }),
        queryClient.invalidateQueries({ queryKey: ['event'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
      ]).then(() => slug),
    [queryClient],
  );
}

export function useSpeakersQuery() {
  return useQuery<Speaker[]>({
    queryKey: queryKeys.speakers,
    queryFn: () => resolveLater(speakers),
  });
}

export function usePastSpeakersQuery() {
  return useQuery<PastSpeaker[]>({
    queryKey: queryKeys.pastSpeakers,
    queryFn: () => resolveLater(pastSpeakers),
  });
}

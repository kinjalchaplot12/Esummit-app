/**
 * List data through React Query, so every list screen gets loading, error,
 * retry and pull-to-refresh behaviour for free.
 *
 * FRONTEND-ONLY: the query functions resolve the placeholder content after a
 * short delay (so skeletons are visible and tested). When the backend is wired,
 * swap each `queryFn` for the matching `api.*` call — screens do not change.
 */

import { useQuery } from '@tanstack/react-query';
import { events, pastSpeakers, speakers } from './placeholder';
import type { PastSpeaker, Speaker, SummitEvent } from './types';

/** Simulated network latency for placeholder data. */
const PLACEHOLDER_LATENCY_MS = 450;

function resolveLater<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), PLACEHOLDER_LATENCY_MS));
}

export const queryKeys = {
  events: ['events'] as const,
  speakers: ['speakers'] as const,
  pastSpeakers: ['speakers', 'past'] as const,
};

export function useEventsQuery() {
  return useQuery<SummitEvent[]>({
    queryKey: queryKeys.events,
    queryFn: () => resolveLater(events),
  });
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

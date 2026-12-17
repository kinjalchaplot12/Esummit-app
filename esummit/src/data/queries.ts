/**
 * Server data through React Query: every screen gets loading, error, retry and
 * pull-to-refresh behaviour for free.
 *
 * Everything here comes from Mobile API v1: events, participation, passes, the
 * vote overview, speakers, investors, sponsors and campus locations.
 *
 * Query keys include the signed-in user's id, so signing in or out reloads the
 * personalised fields (isRegistered, team, eligible) instead of showing stale ones.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, type EventTrack } from '../api/client';
import { toAppEvent, type AppEvent } from '../features/events/model';
import { loadEntryQr, saveEntryQr } from '../features/entryQr/entryQrCache';
import { AppApiError } from '../lib/errors';
import type { EntryQr } from '../lib/schemas';
import { selectUser, useAuthStore } from '../store/authStore';

export const queryKeys = {
  events: (who: string, track: EventTrack) => ['events', who, track] as const,
  event: (who: string, slug: string) => ['event', who, slug] as const,
  participation: (who: string, slug: string) => ['participation', who, slug] as const,
  myPasses: (who: string) => ['myPasses', who] as const,
  accommodation: (who: string) => ['accommodation', who] as const,
  passCatalog: (who: string, track: EventTrack) => ['passCatalog', who, track] as const,
  influencerOverview: (who: string) => ['influencerOverview', who] as const,
  speakers: (track: EventTrack) => ['speakers', track] as const,
  investors: (track: EventTrack) => ['investors', track] as const,
  sponsors: (track: EventTrack) => ['sponsors', track] as const,
  locations: ['locations'] as const,
  entryQr: (who: string) => ['entryQr', who] as const,
  scannerAccess: (who: string) => ['scannerAccess', who] as const,
  notifications: (who: string) => ['notifications', who] as const,
  emergencyContacts: ['emergencyContacts'] as const,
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

/** Passes tab and Profile: the signed-in user's passes and QR codes (§12.6). */
export function useMyPassesQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: queryKeys.myPasses(user?.id ?? 'guest'),
    queryFn: () => api.getMyPasses(),
    enabled: !!user,
  });
}

/** Passes tab: the catalog from GET /passes (§12.5). Empty until organisers add passes. */
/** §12.7: the user's hostel bed, or null (then the section is hidden). */
export function useAccommodationQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: queryKeys.accommodation(user?.id ?? 'guest'),
    queryFn: async () => (await api.getAccommodation()).booking,
    enabled: !!user,
  });
}

/** §16.5: the user's Influencer Summit creator status (Profile row when not NONE). */
export function useMyInfluencerQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: ['myInfluencer', user?.id ?? 'guest'],
    queryFn: () => api.getMyInfluencer(),
    enabled: !!user,
  });
}

/** §14.1: the Campus Ambassador section (works for every signed-in user). */
export function useAmbassadorQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: ['ambassador', user?.id ?? 'guest'],
    queryFn: () => api.getAmbassador(),
    enabled: !!user,
  });
}

export function usePassCatalogQuery() {
  const who = useWho();
  const track = useEventTrack();
  return useQuery({
    queryKey: queryKeys.passCatalog(who, track),
    queryFn: () => api.getPassCatalog(track),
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

/** Speakers (§6.1): this year's and past (`isPast`), in display order. */
export function useSpeakersQuery() {
  const track = useEventTrack();
  return useQuery({
    queryKey: queryKeys.speakers(track),
    queryFn: async () => (await api.listSpeakers(track)).speakers,
  });
}

/** Investors (§6.6, since 1.16.0): this year's and past, in display order. */
export function useInvestorsQuery() {
  const track = useEventTrack();
  return useQuery({
    queryKey: queryKeys.investors(track),
    queryFn: async () => (await api.listInvestors(track)).investors,
  });
}

/** Sponsors (§6.2): this year's (grouped by tier) and past partners. */
export function useSponsorsQuery() {
  const track = useEventTrack();
  return useQuery({
    queryKey: queryKeys.sponsors(track),
    queryFn: async () => (await api.listSponsors(track)).sponsors,
  });
}

/**
 * The account's entry QR (§18.1): one per account, made by the website, never changes.
 * Fetched after sign-in (the tab layout mounts this) and on pull-to-refresh; each answer
 * is saved on the device, and with no connection the saved copy is shown, so the QR
 * works offline at the gate. The app never makes a QR.
 */
export function useEntryQrQuery() {
  const user = useAuthStore(selectUser);
  const id = user?.id ?? 'guest';
  return useQuery<EntryQr>({
    queryKey: queryKeys.entryQr(id),
    enabled: !!user,
    staleTime: Infinity,
    queryFn: async () => {
      try {
        const qr = await api.getEntryQr();
        await saveEntryQr(id, qr);
        return qr;
      } catch (err) {
        // Offline (or the server is down): the saved copy is the same QR.
        const cached = await loadEntryQr(id);
        if (cached) return cached;
        throw err;
      }
    },
    retry: (count, err) => !(err instanceof AppApiError && err.statusCode === 401) && count < 2,
  });
}

/**
 * Scanner access (§18.2): `canScan` shows "Open scanner"; `modes` fill "Scanning for".
 * Loaded after sign-in and whenever Profile or the scanner opens.
 */
export function useScannerAccessQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: queryKeys.scannerAccess(user?.id ?? 'guest'),
    queryFn: () => api.getScannerAccess(),
    enabled: !!user,
    refetchOnMount: 'always',
  });
}

/**
 * Notifications (§13, mobile-app-guide.md §8): loaded when the app opens (the tab layout
 * mounts this for the badge), when it comes back to the foreground, and on pull-to-refresh.
 */
export function useNotificationsQuery() {
  const user = useAuthStore(selectUser);
  return useQuery({
    queryKey: queryKeys.notifications(user?.id ?? 'guest'),
    queryFn: () => api.listNotifications(30),
    enabled: !!user,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true, // = app back in the foreground (focusManager in app/_layout.tsx)
  });
}

/**
 * Emergency contacts (app-only table, docs/emergency-contacts-backend-request.md).
 * Until the server has the endpoint it answers 404: that's "not set up yet" (an empty
 * list), not an error.
 */
export function useEmergencyContactsQuery() {
  return useQuery({
    queryKey: queryKeys.emergencyContacts,
    queryFn: async () => {
      try {
        return (await api.listEmergencyContacts()).contacts;
      } catch (err) {
        if (err instanceof AppApiError && err.statusCode === 404) return [];
        throw err;
      }
    },
    staleTime: 10 * 60 * 1000,
  });
}

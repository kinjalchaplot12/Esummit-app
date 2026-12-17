/**
 * API client — the one module that talks to Mobile API v1.
 *
 * Contract: mobile-api-v1.md (1.20.0) and openapi-v1.yaml. Only documented
 * endpoints are called; the backend is shared with the live websites and is
 * never changed from here.
 *
 * - Unwraps `{ success: true, data, meta }`; errors become AppApiError with the
 *   server's `error.code` and ready-to-show `error.message`.
 * - Sends `Authorization: Bearer` whenever a token is stored (public endpoints
 *   use it to personalise results, §2.1 rule 6). `auth: false` never sends one.
 * - §2.1 token rules: on 401 TOKEN_EXPIRED → ONE refresh (single-flight; other
 *   requests wait for it), save the new pair first, then retry once. On
 *   INVALID_TOKEN / UNAUTHORIZED, or a rejected refresh → clear tokens and fire
 *   `onUnauthorized`. A refresh that fails because the phone is offline does
 *   NOT sign the user out.
 * - When ENV.USE_MOCK_API is true every call is answered by src/mocks.
 */

import { Platform } from 'react-native';
import { z } from 'zod';
import ENV from '../config/env';
import { AppApiError } from '../lib/errors';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '../lib/secureStorage';
import { mockRequest } from '../mocks/handlers';
import {
  AuthSuccessDataSchema,
  AccommodationSchema,
  AmbassadorOverviewSchema,
  IssuablePassesSchema,
  LeaderboardSchema,
  PassGivenSchema,
  PassQuoteSchema,
  PersonPassesSchema,
  MyInfluencerSchema,
  VoteCategoriesSchema,
  VoteCategorySchema,
  VoteResultSchema,
  AuthTokensSchema,
  CancelRegistrationResponseSchema,
  ContactInfoSchema,
  ContactSentSchema,
  CreateTeamResponseSchema,
  DeleteAccountResultSchema,
  DeletePreviewSchema,
  PasswordChangeResultSchema,
  EntryQrSchema,
  EventDetailSchema,
  GalleryPageSchema,
  StartupListSchema,
  TeamSectionsSchema,
  TestimonialListSchema,
  EventListResponseSchema,
  InfluencerOverviewSchema,
  JoinTeamResponseSchema,
  InvestorListSchema,
  LocationListResponseSchema,
  LeaveTeamResponseSchema,
  MessageResponseSchema,
  MyPassesSchema,
  SubmissionInitSchema,
  SubmissionVersionSchema,
  EmergencyContactListSchema,
  NotificationListSchema,
  NotificationsReadSchema,
  PassCatalogSchema,
  OnboardingFormDataSchema,
  OnboardingSaveResponseSchema,
  ParticipationSchema,
  RegisterEventResponseSchema,
  RegisterResponseSchema,
  RemoveMemberResponseSchema,
  SaveAnswersResponseSchema,
  ScannerAccessSchema,
  ScannerEntriesSchema,
  ScannerMarkSchema,
  ScannerPeopleSchema,
  ScannerUndoSchema,
  ScanResultSchema,
  SpeakerListSchema,
  SponsorListSchema,
  UserSchema,
  type AmbassadorApplication,
  type InfluencerApplicationInput,
  type ApiEvent,
  type AnswerInput,
  type OnboardingInput,
  type ScanMode,
  type StartupDetailsInput,
} from '../lib/schemas';

// ─── 401 event bus ────────────────────────────────────────────────────────────
// The auth store listens so a revoked session signs the user out everywhere.

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(fn: UnauthorizedListener): () => void {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
}

function emitUnauthorized(): void {
  unauthorizedListeners.forEach((fn) => fn());
}

// ─── Transport ────────────────────────────────────────────────────────────────

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  contentType?: 'image/jpeg';
  /** false = never attach the Bearer token (sign-in endpoints). Default true. */
  auth?: boolean;
  /** Use this access token instead of the stored one (right after sign-in). */
  token?: string;
}

interface RawResponse {
  status: number;
  json: unknown;
  retryAfter: string | null;
}

const NETWORK_ERROR = () =>
  new AppApiError(0, 'NETWORK_ERROR', "Couldn't connect. Check your connection and try again.");

async function send(path: string, method: Method, body: unknown, token: string | null, contentType?: 'image/jpeg'): Promise<RawResponse> {
  if (ENV.USE_MOCK_API) {
    const { status, json } = await mockRequest(method, path, body instanceof ArrayBuffer ? undefined : body, token);
    return { status, json, retryAfter: null };
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-App-Version': ENV.APP_VERSION,
    'X-Platform': Platform.OS,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = contentType ?? 'application/json';

  let response: Response;
  try {
    response = await fetch(`${ENV.API_BASE_URL}${path}`, {
      method,
      headers,
      body: body instanceof ArrayBuffer ? (body as BodyInit) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw NETWORK_ERROR();
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    // Non-JSON body (proxy error page etc.) — handled as a generic failure below.
  }
  return { status: response.status, json, retryAfter: response.headers.get('Retry-After') };
}

function toApiError(raw: RawResponse): AppApiError {
  const err = (raw.json as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null)?.error;
  const code = typeof err?.code === 'string' ? err.code : raw.status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'UNKNOWN_ERROR';
  const message =
    typeof err?.message === 'string' ? err.message : 'Something went wrong on our side. Please try again.';
  const details = (err?.details && typeof err.details === 'object' ? err.details : {}) as Record<string, unknown>;
  if (raw.retryAfter) details.retryAfterSeconds = Number(raw.retryAfter);
  return new AppApiError(raw.status, code, message, details);
}

// ─── Single-flight refresh (§2.1 rules 2–3) ───────────────────────────────────

let refreshing: Promise<string> | null = null;

/** Resolves to a new access token, or rejects (AppApiError). Only one runs at a time. */
function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) throw new AppApiError(401, 'INVALID_TOKEN', 'Please sign in again.');
      const raw = await send('/auth/token/refresh', 'POST', { refreshToken }, null);
      if (raw.status < 200 || raw.status >= 300) throw toApiError(raw);
      const tokens = AuthTokensSchema.parse(unwrap(raw.json));
      await saveTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
      return tokens.accessToken;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function signOutLocally(): Promise<void> {
  await clearTokens().catch(() => undefined);
  emitUnauthorized();
}

function unwrap(json: unknown): unknown {
  const env = json as { success?: unknown; data?: unknown } | null;
  return env && env.success === true && 'data' in env ? env.data : json;
}

async function request<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, auth = true, contentType } = options;
  let token = auth ? (options.token ?? (await getAccessToken())) : null;

  let raw = await send(path, method, body, token, contentType);

  if (raw.status === 401 && token) {
    const code = toApiError(raw).code;
    if (code === 'TOKEN_EXPIRED') {
      try {
        token = await refreshAccessToken();
      } catch (err) {
        // Offline during refresh: keep the session, surface the network error.
        if (err instanceof AppApiError && err.code === 'NETWORK_ERROR') throw err;
        await signOutLocally();
        throw new AppApiError(401, 'INVALID_TOKEN', 'Your session has ended. Please sign in again.');
      }
      raw = await send(path, method, body, token, contentType);
    }
    if (raw.status === 401) {
      const again = toApiError(raw);
      if (['TOKEN_EXPIRED', 'INVALID_TOKEN', 'UNAUTHORIZED'].includes(again.code)) {
        await signOutLocally();
      }
      throw again;
    }
  }

  if (raw.status < 200 || raw.status >= 300) throw toApiError(raw);

  const parsed = schema.safeParse(unwrap(raw.json));
  if (!parsed.success) {
    if (__DEV__) console.warn(`[api] ${method} ${path} response did not match schema`, parsed.error.issues);
    throw new AppApiError(0, 'SCHEMA_MISMATCH', 'The app received data it did not expect. Please update the app.');
  }
  return parsed.data;
}

// ─── Typed API surface (only documented endpoints) ────────────────────────────

export type EventTrack = 'main' | 'schools';

const slugPath = (slug: string) => `/events/${encodeURIComponent(slug)}`;

/** Upper bound on pages fetched for one list, so a server bug can't loop forever. */
const MAX_EVENT_PAGES = 10;

export const api = {
  // §2 Authentication — sign-in endpoints never carry a token.
  login: (body: { email: string; password: string }) =>
    request('/auth/login', AuthSuccessDataSchema, { method: 'POST', body, auth: false }),

  register: (body: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    referralCode?: string;
  }) => request('/auth/register', RegisterResponseSchema, { method: 'POST', body, auth: false }),

  resendVerification: (email: string) =>
    request('/auth/resend-verification', MessageResponseSchema, {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  forgotPassword: (email: string) =>
    request('/auth/forgot-password', MessageResponseSchema, {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  loginWithGoogle: (idToken: string) =>
    request('/auth/google', AuthSuccessDataSchema, { method: 'POST', body: { idToken }, auth: false }),

  // §2.12 — Sign in with Apple (raw nonce; the name only on Apple's first sign-in).
  loginWithApple: (body: { identityToken: string; nonce: string; firstName?: string; lastName?: string }) =>
    request('/auth/apple', AuthSuccessDataSchema, { method: 'POST', body, auth: false }),

  logout: (refreshToken: string | null) =>
    request('/auth/logout', MessageResponseSchema, {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
    }),

  // §4 Profile & onboarding
  getMe: (token?: string) => request('/users/me', UserSchema, { token }),
  saveProfilePhoto: (jpeg: ArrayBuffer) => request('/users/me/photo', z.object({ profilePhotoUrl: z.string().url() }), { method: 'PUT', body: jpeg, contentType: 'image/jpeg' }),
  removeProfilePhoto: () => request('/users/me/photo', z.object({ profilePhotoUrl: z.null() }), { method: 'DELETE' }),

  getOnboarding: () => request('/users/me/onboarding', OnboardingFormDataSchema),

  // §14 — Campus Ambassador section, apply, missing detail, leaderboard (approved CAs only).
  getAmbassador: () => request('/users/me/ambassador', AmbassadorOverviewSchema),
  applyAmbassador: (body: AmbassadorApplication) =>
    request('/users/me/ambassador', AmbassadorOverviewSchema, { method: 'POST', body }),
  addAmbassadorDetails: (body: { instagram: string }) =>
    request('/users/me/ambassador/details', z.object({ instagram: z.string() }), { method: 'POST', body }),
  getLeaderboard: () => request('/ambassadors/leaderboard', LeaderboardSchema),

  // §17 — Contact us: topics + team (public), send (token optional: replies go to the account's email).
  getContact: () => request('/contact', ContactInfoSchema),
  sendContact: (body: { name: string; email?: string; phone?: string; topic: string; message: string }) =>
    request('/contact', ContactSentSchema, { method: 'POST', body }),

  // §2.11 — set a first password (Google/Apple accounts) or change it. This device stays signed in.
  setPassword: (body: { currentPassword?: string; newPassword: string; confirmPassword: string }) =>
    request('/users/me/password', PasswordChangeResultSchema, { method: 'POST', body }),

  // §4.4 — delete the account: preview (changes nothing), then delete.
  getDeletePreview: () => request('/users/me/delete', DeletePreviewSchema),
  deleteAccount: (body: { confirm: 'DELETE'; password?: string; appleAuthorizationCode?: string }) =>
    request('/users/me/delete', DeleteAccountResultSchema, { method: 'POST', body }),

  saveOnboarding: (body: OnboardingInput) =>
    request('/users/me/onboarding', OnboardingSaveResponseSchema, { method: 'POST', body }),

  // §3 Events
  listEvents: (params: { track?: EventTrack; page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.track) q.set('track', params.track);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request(`/events${qs ? `?${qs}` : ''}`, EventListResponseSchema);
  },

  /** Every page of GET /events (50 per page), in the server's date order. */
  listAllEvents: async (track?: EventTrack): Promise<ApiEvent[]> => {
    const all: ApiEvent[] = [];
    for (let page = 1; page <= MAX_EVENT_PAGES; page++) {
      const res = await api.listEvents({ track, page, limit: 50 });
      all.push(...res.events);
      if (!res.pagination.hasNextPage) break;
    }
    return all;
  },

  getEvent: (slug: string) => request(slugPath(slug), EventDetailSchema),

  getParticipation: (slug: string) => request(`${slugPath(slug)}/participation`, ParticipationSchema),
  saveAnswers: (slug: string, answers: AnswerInput[]) =>
    request(`${slugPath(slug)}/answers`, SaveAnswersResponseSchema, { method: 'PUT', body: { answers } }),

  /** §3.4 — individual registration (Founders' 10 sends `startup`). */
  registerForEvent: (slug: string, startup?: StartupDetailsInput) =>
    request(`${slugPath(slug)}/register`, RegisterEventResponseSchema, {
      method: 'POST',
      body: startup ? { startup } : undefined,
    }),

  // §16.6 — applying as a creator is registering for the Influencer Summit event.
  applyAsInfluencer: (slug: string, influencer: InfluencerApplicationInput) =>
    request(`${slugPath(slug)}/register`, RegisterEventResponseSchema, { method: 'POST', body: { influencer } }),

  /** §12.2 — cancel an individual registration. */
  cancelRegistration: (slug: string) =>
    request(`${slugPath(slug)}/register`, CancelRegistrationResponseSchema, { method: 'DELETE' }),

  // §5.2 Teams
  createTeam: (slug: string, name: string, startup?: StartupDetailsInput) =>
    request(`${slugPath(slug)}/teams`, CreateTeamResponseSchema, {
      method: 'POST',
      body: startup ? { name, startup } : { name },
    }),

  joinTeam: (slug: string, joinCode: string) =>
    request(`${slugPath(slug)}/teams/join`, JoinTeamResponseSchema, {
      method: 'POST',
      body: { joinCode },
    }),

  leaveTeam: (slug: string) =>
    request(`${slugPath(slug)}/teams/leave`, LeaveTeamResponseSchema, { method: 'POST' }),

  removeTeamMember: (slug: string, userId: string) =>
    request(`${slugPath(slug)}/teams/remove-member`, RemoveMemberResponseSchema, {
      method: 'POST',
      body: { userId },
    }),

  // §5.3 — upload: init → PUT the bytes to Google Drive (uploadSubmission.ts) → complete.
  initSubmission: (slug: string, fileName: string, sizeBytes: number) =>
    request(`${slugPath(slug)}/submission/init`, SubmissionInitSchema, {
      method: 'POST',
      body: { fileName, sizeBytes },
    }),
  completeSubmission: (slug: string, uploadToken: string) =>
    request(`${slugPath(slug)}/submission/complete`, SubmissionVersionSchema, {
      method: 'POST',
      body: { uploadToken },
    }),
  // §5.4 — a Google Drive link for LINK rounds.
  submitLink: (slug: string, url: string) =>
    request(`${slugPath(slug)}/submission/link`, SubmissionVersionSchema, {
      method: 'POST',
      body: { url },
    }),

  // §12.5 — pass catalog (public; the token fills `owned` and the right buyUrl).
  getPassCatalog: (track?: EventTrack) =>
    request(`/passes${track ? `?track=${track}` : ''}`, PassCatalogSchema),

  // §12.6 — the signed-in user's passes (QR data, status) + hasActivePass / buyUrl.
  getMyPasses: () => request('/users/me/passes', MyPassesSchema),

  // §12.7 — the user's hostel bed (booked on the website), or booking: null.
  getAccommodation: () => request('/users/me/accommodation', AccommodationSchema),

  // §16.2 — Home's "Vote for creators" card.
  getInfluencerOverview: () => request('/influencers/categories', InfluencerOverviewSchema),

  // §16.2–16.5 — the vote (token optional), one category, vote / move / take back, my creator status.
  getVoteCategories: () => request('/influencers/categories', VoteCategoriesSchema),
  getVoteCategory: (slug: string) =>
    request(`/influencers/categories/${encodeURIComponent(slug)}`, VoteCategorySchema),
  vote: (influencerId: string) =>
    request('/influencers/votes', VoteResultSchema, { method: 'POST', body: { influencerId } }),
  takeBackVote: (categorySlug: string) =>
    request(`/influencers/votes/${encodeURIComponent(categorySlug)}`, z.object({ removed: z.boolean() }), {
      method: 'DELETE',
    }),
  getMyInfluencer: () => request('/users/me/influencer', MyInfluencerSchema),

  // §6.1 / §6.6 / §6.2 — public content lists, in the organisers' display order.
  // §6.3–6.4, §12.3–12.4 — gallery (paged, newest first), testimonials, startups, organising team.
  listGallery: (track: EventTrack, page: number) =>
    request(`/gallery?track=${track}&page=${page}&limit=30`, GalleryPageSchema, { auth: false }),
  listTestimonials: (track: EventTrack) =>
    request(`/testimonials?track=${track}`, TestimonialListSchema, { auth: false }),
  listStartups: () => request('/startups', StartupListSchema, { auth: false }),
  getTeam: () => request('/team', TeamSectionsSchema, { auth: false }),

  listSpeakers: (track?: EventTrack) =>
    request(`/speakers${track ? `?track=${track}` : ''}`, SpeakerListSchema, { auth: false }),
  listInvestors: (track?: EventTrack) =>
    request(`/investors${track ? `?track=${track}` : ''}`, InvestorListSchema, { auth: false }),
  listSponsors: (track?: EventTrack) =>
    request(`/sponsors${track ? `?track=${track}` : ''}`, SponsorListSchema, { auth: false }),

  // §6.5 — Map tab: active campus places, in display order (public).
  listLocations: () => request('/locations', LocationListResponseSchema, { auth: false }),
  // Requested (docs/emergency-contacts-backend-request.md); 404 until the server has it.
  listEmergencyContacts: () => request('/emergency-contacts', EmergencyContactListSchema, { auth: false }),

  // §13 — notifications (newest first). No ids marks all read, like opening the list on the website.
  listNotifications: (limit = 30) => request(`/users/me/notifications?limit=${limit}`, NotificationListSchema),
  markNotificationsRead: (ids?: string[]) =>
    request('/users/me/notifications/read', NotificationsReadSchema, {
      method: 'POST',
      body: ids && ids.length > 0 ? { ids } : {},
    }),

  // §18.1 — the account's entry QR (made by the website on first request; never by the app).
  getEntryQr: () => request('/users/me/entry-qr', EntryQrSchema),

  // §18.2–18.6 — scanner (organisers and volunteers; every call is checked on the server).
  getScannerAccess: () => request('/scanner/access', ScannerAccessSchema),

  /** §18.3 — send exactly what the camera read. A refusal is a normal answer (result DENIED). */
  scan: (target: ScanTarget, code: string) =>
    request('/scanner/scan', ScanResultSchema, { method: 'POST', body: { ...targetBody(target), code } }),

  findPeople: (target: ScanTarget, q: string) =>
    request(`/scanner/people?${targetQuery(target, { q })}`, ScannerPeopleSchema),

  markPresent: (target: ScanTarget, userId: string, reason: string) =>
    request('/scanner/mark', ScannerMarkSchema, {
      method: 'POST',
      body: { ...targetBody(target), userId, reason },
    }),

  undoEntry: (kind: ScanMode, id: string, reason: string) =>
    request('/scanner/undo', ScannerUndoSchema, { method: 'POST', body: { kind, id, reason } }),

  /** §18.6 — newest first; gate defaults to today (India time). */
  listEntries: (target: ScanTarget, limit = 10) =>
    request(`/scanner/entries?${targetQuery(target, { limit: String(limit) })}`, ScannerEntriesSchema),
};

/** §18.8 — giving passes at the scanner (canIssuePasses only). */
export const scannerPasses = {
  list: () => request('/scanner/passes', IssuablePassesSchema),
  ofPerson: (userId: string) =>
    request(`/scanner/passes/person?userId=${encodeURIComponent(userId)}`, PersonPassesSchema),
  quote: (body: { passTypeId: string; userId: string; code?: string }) =>
    request('/scanner/passes/quote', PassQuoteSchema, { method: 'POST', body }),
  give: (body: { passTypeId: string; userId: string; amount: number; code?: string; reference?: string; reason: string }) =>
    request('/scanner/passes/give', PassGivenSchema, { method: 'POST', body }),
  takeBack: (orderNumber: string, reason: string) =>
    request('/scanner/passes/take-back', z.object({ orderNumber: z.string(), holders: z.number().optional() }), {
      method: 'POST',
      body: { orderNumber, reason },
    }),
};

/** What the scanner is checking: the gate, or one event (eventId from GET /scanner/access). */
export type ScanTarget = { mode: 'GATE' } | { mode: 'EVENT'; eventId: string };

function targetBody(t: ScanTarget) {
  return t.mode === 'EVENT' ? { mode: t.mode, eventId: t.eventId } : { mode: t.mode };
}

function targetQuery(t: ScanTarget, extra: Record<string, string>): string {
  const q = new URLSearchParams({ mode: t.mode, ...(t.mode === 'EVENT' ? { eventId: t.eventId } : {}), ...extra });
  return q.toString();
}

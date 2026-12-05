/**
 * Axios client for Mobile API v1 (mobile-api-v1.md).
 *
 * - Base URL from EXPO_PUBLIC_API_URL (src/config/env.ts).
 * - Access token read from expo-secure-store and attached to every request
 *   (pass `skipAuth: true` for public auth endpoints).
 * - Success envelope `{ success, data, meta }` is unwrapped to `data`.
 * - 401 → one silent refresh (single-flight) and retry; if refresh is rejected,
 *   tokens are cleared and `onUnauthorized` listeners fire (auto-logout).
 *   A refresh that fails because the device is offline does NOT log out.
 * - Every failure is thrown as AppApiError (statusCode 0 + NETWORK_ERROR when offline).
 *
 * NOT YET WIRED: src/api/client.ts still uses fetch. Next step is to point its
 * `api.*` functions at `request()` below and add a mock axios adapter.
 */

import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import type { z } from 'zod';
import ENV from '../config/env';
import { AppApiError } from '../lib/errors';
import { AuthTokensSchema } from '../lib/schemas';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '../lib/secureStorage';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Do not attach the bearer token, and never auto-logout on 401. */
    skipAuth?: boolean;
    /** Internal: request already retried after a refresh. */
    _retry?: boolean;
  }
}

export const NETWORK_ERROR = 'NETWORK_ERROR';

// ─── Auto-logout bus ──────────────────────────────────────────────────────────

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();

export function onUnauthorized(fn: Listener): () => void {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
}

async function forceLogout(): Promise<void> {
  await clearTokens().catch(() => undefined);
  unauthorizedListeners.forEach((fn) => fn());
}

// ─── Instance ─────────────────────────────────────────────────────────────────

export const http = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    'X-App-Version': ENV.APP_VERSION,
    'X-Platform': Platform.OS,
  },
});

http.interceptors.request.use(async (config) => {
  if (!config.skipAuth && !config.headers.Authorization) {
    const token = await getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Errors ───────────────────────────────────────────────────────────────────

export function toAppApiError(error: unknown): AppApiError {
  if (error instanceof AppApiError) return error;
  if (axios.isAxiosError(error)) {
    const res = error.response;
    if (!res) {
      return new AppApiError(0, NETWORK_ERROR, "You're offline or the server can't be reached.");
    }
    const body = res.data as { error?: { code?: unknown; message?: unknown; details?: unknown } } | undefined;
    const e = body?.error;
    const details = (e?.details && typeof e.details === 'object' ? e.details : {}) as Record<string, unknown>;
    const retryAfter = res.headers?.['retry-after'];
    if (retryAfter) details.retryAfterSeconds = Number(retryAfter);
    return new AppApiError(
      res.status,
      typeof e?.code === 'string' ? e.code : 'UNKNOWN_ERROR',
      typeof e?.message === 'string' ? e.message : 'Something went wrong. Please try again.',
      details,
    );
  }
  return new AppApiError(0, 'UNKNOWN_ERROR', error instanceof Error ? error.message : 'Unknown error');
}

export const isNetworkError = (e: unknown): boolean =>
  e instanceof AppApiError && e.code === NETWORK_ERROR;

// ─── Refresh (single-flight) ──────────────────────────────────────────────────

let refreshing: Promise<string | null> | null = null;

/** New access token, `null` if the session is dead. Throws AppApiError when offline. */
function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;
    try {
      const res = await http.post('/auth/token/refresh', { refreshToken }, { skipAuth: true });
      const tokens = AuthTokensSchema.parse(res.data);
      await saveTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
      return tokens.accessToken;
    } catch (err) {
      const e = toAppApiError(err);
      if (isNetworkError(e)) throw e; // offline: keep the session
      return null;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// ─── Response interceptors ────────────────────────────────────────────────────

http.interceptors.response.use(
  (res) => {
    const body = res.data as { success?: unknown; data?: unknown } | undefined;
    if (body && body.success === true && 'data' in body) res.data = body.data;
    return res;
  },
  async (error: AxiosError) => {
    const config = error.config;
    if (error.response?.status === 401 && config && !config.skipAuth) {
      if (!config._retry) {
        const token = await refreshAccessToken(); // throws when offline
        if (token) {
          config._retry = true;
          config.headers.Authorization = `Bearer ${token}`;
          return http(config);
        }
      }
      await forceLogout();
      throw new AppApiError(401, 'UNAUTHORIZED', 'Your session has expired. Please log in again.');
    }
    throw toAppApiError(error);
  },
);

// ─── Typed request helper ─────────────────────────────────────────────────────

export async function request<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  config: AxiosRequestConfig,
): Promise<T> {
  const res = await http.request(config);
  const parsed = schema.safeParse(res.data);
  if (!parsed.success) {
    throw new AppApiError(0, 'SchemaValidation', `Response schema mismatch: ${parsed.error.message}`);
  }
  return parsed.data;
}

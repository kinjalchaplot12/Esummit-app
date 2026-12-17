/**
 * Auth service — the one seam between the UI and authentication.
 *
 * Screens call `useAuthActions()` (./useAuthActions.ts), which calls this and
 * then stores the result in the Zustand auth store.
 *
 * Implements mobile-api-v1.md §2 (same accounts as the website):
 *   login          POST /auth/login, then GET /users/me for the full profile
 *   register       POST /auth/register — NO tokens: the user verifies their
 *                  email (link opens the website), then logs in
 *   Google         native Google Sign-In → ID token → POST /auth/google
 *   restore        stored token → GET /users/me (refreshes if expired)
 *   logout         POST /auth/logout with the refresh token, then local clear
 *
 * Tokens live only in SecureStore (src/lib/secureStorage.ts). A small,
 * non-sensitive summary of the user (id, name, email, role, onboarding flag)
 * is cached so a signed-in user who opens the app offline stays signed in.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../api/client';
import ENV from '../../config/env';
import { AppApiError } from '../../lib/errors';
import type { RegisterResponse, User } from '../../lib/schemas';
import { getAccessToken, getRefreshToken, type TokenPair } from '../../lib/secureStorage';
import { getAppleCredential, markAppleTurnedOff } from './appleSignIn';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  referralCode?: string;
}

export interface AuthSession {
  user: User;
  tokens: TokenPair;
}

const USER_CACHE_KEY = 'esummit_user_summary';

type UserSummary = Pick<User, 'id' | 'name' | 'email' | 'role' | 'onboardingCompleted' | 'profilePhotoUrl'>;

export async function cacheUserSummary(user: User | null): Promise<void> {
  try {
    if (!user) {
      await AsyncStorage.removeItem(USER_CACHE_KEY);
      return;
    }
    const summary: UserSummary = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
      profilePhotoUrl: user.profilePhotoUrl ?? null,
    };
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(summary));
  } catch {
    // Non-fatal: only offline start-up uses this.
  }
}

async function cachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

async function sessionFrom(pending: ReturnType<typeof api.login>): Promise<AuthSession> {
  const { tokens } = await pending;
  // The sign-in `user` is a summary (§2.2); load the full profile with the new token.
  const user = await api.getMe(tokens.accessToken);
  return { user, tokens: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken } };
}

/**
 * Signs out of Google inside the app (not from the phone), so the next "Continue with
 * Google" shows the account picker instead of reusing the last account. Best effort: a
 * build without the Google module, or no Google session, is fine.
 */
export async function forgetGoogleAccount(): Promise<void> {
  try {
    const mod: typeof import('@react-native-google-signin/google-signin') = require('@react-native-google-signin/google-signin');
    await mod.GoogleSignin.signOut();
  } catch {
    // Nothing to forget.
  }
}

/** Native Google Sign-In → ID token. Loaded lazily: the native module is absent in Expo Go. */
async function getGoogleIdToken(): Promise<string> {
  if (!ENV.GOOGLE_WEB_CLIENT_ID) {
    throw new AppApiError(
      0,
      'GOOGLE_NOT_CONFIGURED',
      "Google sign-in isn't set up in this build yet. Please use your email and password.",
    );
  }
  let mod: typeof import('@react-native-google-signin/google-signin');
  try {
    mod = require('@react-native-google-signin/google-signin');
  } catch {
    throw new AppApiError(
      0,
      'GOOGLE_NOT_AVAILABLE',
      'Google sign-in needs the full app build. Please use your email and password here.',
    );
  }
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = mod;
  try {
    GoogleSignin.configure({
      webClientId: ENV.GOOGLE_WEB_CLIENT_ID,
      iosClientId: ENV.GOOGLE_IOS_CLIENT_ID || undefined,
    });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Forget the Google account used last time, so Google always asks which account to use
    // (also after a session expired, when logout() didn't run).
    await GoogleSignin.signOut().catch(() => undefined);
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      throw new AppApiError(0, 'CANCELLED', 'Google sign-in was cancelled.');
    }
    if (!response.data.idToken) {
      // No ID token = webClientId is not a web OAuth client of the same Google project.
      // (A different message from "not set up", so the two problems can be told apart.)
      throw new AppApiError(
        0,
        'GOOGLE_NO_ID_TOKEN',
        "Google didn't send a sign-in token, so the app's Google setup isn't complete yet. Please use your email and password.",
      );
    }
    return response.data.idToken;
  } catch (err) {
    if (err instanceof AppApiError) throw err;
    throw googleError(err, isErrorWithCode(err) ? err.code : undefined, statusCodes);
  }
}

/** Native Google Sign-In failure → an AppApiError the login screen can show. */
function googleError(
  err: unknown,
  code: string | undefined,
  statusCodes: { SIGN_IN_CANCELLED: string; IN_PROGRESS: string; PLAY_SERVICES_NOT_AVAILABLE: string },
): AppApiError {
  if (__DEV__) console.warn('[Google sign-in] failed', code, err instanceof Error ? err.message : err);
  switch (code) {
    case statusCodes.SIGN_IN_CANCELLED:
    case statusCodes.IN_PROGRESS:
      return new AppApiError(0, 'CANCELLED', 'Google sign-in was cancelled.');
    case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
      return new AppApiError(
        0,
        'GOOGLE_PLAY_SERVICES',
        'Google Play services is missing or out of date on this phone. Update it, or use your email and password.',
      );
    case '10': // Android DEVELOPER_ERROR: no Android OAuth client for this package name + SHA-1.
      return new AppApiError(
        0,
        'GOOGLE_NOT_CONFIGURED',
        "Google sign-in isn't set up for this version of the app yet. Please use your email and password.",
      );
    case '7': // Android NETWORK_ERROR
      return new AppApiError(0, 'NETWORK_ERROR', "Couldn't reach Google. Check your connection and try again.");
    default:
      return new AppApiError(0, 'GOOGLE_FAILED', 'Google sign-in failed. Please try again.');
  }
}

export const authService = {
  login: (input: LoginInput): Promise<AuthSession> =>
    sessionFrom(api.login({ email: input.email.trim().toLowerCase(), password: input.password })),

  register: (input: RegisterInput): Promise<RegisterResponse> =>
    api.register({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      confirmPassword: input.confirmPassword,
      ...(input.referralCode?.trim() ? { referralCode: input.referralCode.trim() } : {}),
    }),

  resendVerification: (email: string) => api.resendVerification(email.trim().toLowerCase()),

  forgotPassword: (email: string) => api.forgotPassword(email.trim().toLowerCase()),

  loginWithApple: async (): Promise<AuthSession> => {
    const cred = await getAppleCredential();
    try {
      return await sessionFrom(api.loginWithApple(cred));
    } catch (err) {
      // Apple isn't switched on on this server yet: hide the button (§2.12).
      if (err instanceof AppApiError && err.code === 'SERVICE_UNAVAILABLE') markAppleTurnedOff();
      throw err;
    }
  },

  loginWithGoogle: async (): Promise<AuthSession> => {
    // Mock mode answers without the native SDK so the flow can be tried in Expo Go.
    const idToken = ENV.USE_MOCK_API ? 'mock-google-id-token' : await getGoogleIdToken();
    return sessionFrom(api.loginWithGoogle(idToken));
  },

  /** Signed-in user from the stored session, or null. Offline → the cached summary. */
  restoreSession: async (): Promise<User | null> => {
    if (!(await getAccessToken())) return null;
    try {
      const user = await api.getMe();
      void cacheUserSummary(user);
      return user;
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'NETWORK_ERROR') return cachedUser();
      return null; // revoked / invalid: the client already cleared the tokens
    }
  },

  /** Revokes this device's session on the server (best effort). Tokens are cleared by the store. */
  logout: async (): Promise<void> => {
    const refreshToken = await getRefreshToken();
    if (await getAccessToken()) {
      await api.logout(refreshToken).catch(() => undefined);
    }
    await forgetGoogleAccount();
    await cacheUserSummary(null);
  },
};

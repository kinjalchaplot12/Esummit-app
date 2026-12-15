/**
 * Auth store (Zustand) — single source of truth for who is signed in.
 *
 * - Holds the current profile (GET /users/me) in memory.
 * - Tokens live only in SecureStore; this store never exposes them.
 * - Listens for a revoked session from the API client and signs out locally.
 */

import { create } from 'zustand';
import { api, onUnauthorized } from '../api/client';
import { authService, cacheUserSummary, forgetGoogleAccount } from '../features/auth/authService';
import { clearEntryQr } from '../features/entryQr/entryQrCache';
import type { User } from '../lib/schemas';
import { clearTokens, saveTokens, type TokenPair } from '../lib/secureStorage';

interface AuthState {
  user: User | null;
  /** True while restoring the session on boot. */
  isLoading: boolean;

  setUser: (user: User | null) => void;
  /** Save the tokens, then mark the user signed in. */
  login: (tokens: TokenPair, user: User) => Promise<void>;
  /** Reload GET /users/me (after onboarding or a profile edit). */
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
  /** Clears this device only, without telling the server (after the account was deleted, §4.4). */
  forgetSession: () => Promise<void>;
  setLoading: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>((set, get) => {
  onUnauthorized(() => {
    void cacheUserSummary(null);
    void clearEntryQr();
    set({ user: null, isLoading: false });
  });

  return {
    user: null,
    isLoading: true,

    setUser: (user) => {
      void cacheUserSummary(user);
      set({ user });
    },

    login: async (tokens, user) => {
      await saveTokens(tokens); // §2.1 rule 1: secure storage, before anything else
      void cacheUserSummary(user);
      set({ user, isLoading: false });
    },

    refreshUser: async () => {
      if (!get().user) return null;
      const user = await api.getMe();
      get().setUser(user);
      return user;
    },

    logout: async () => {
      await authService.logout(); // needs the tokens, so it runs before clearing them
      await clearTokens();
      await clearEntryQr(); // §18.1: delete the saved entry QR on sign-out
      set({ user: null });
    },

    forgetSession: async () => {
      await clearTokens();
      await clearEntryQr();
      await cacheUserSummary(null);
      await forgetGoogleAccount();
      set({ user: null });
    },

    setLoading: (v) => set({ isLoading: v }),
  };
});

// ─── Selectors ────────────────────────────────────────────────────────────────
export const selectUser = (s: AuthState) => s.user;
export const selectIsLoading = (s: AuthState) => s.isLoading;
export const selectIsLoggedIn = (s: AuthState) => s.user !== null;
export const selectOnboardingDone = (s: AuthState) => s.user?.onboardingCompleted === true;
export const selectEmailVerified = (s: AuthState) => !!s.user?.emailVerified;

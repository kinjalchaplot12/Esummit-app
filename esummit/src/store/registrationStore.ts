/**
 * Events the user registered for (Zustand + AsyncStorage). Not sensitive → AsyncStorage.
 *
 * FRONTEND-ONLY: registration is local until the register / cancel endpoints are
 * wired; then `toggle` calls the API and this store becomes a cache of the result.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'esummit_registrations';

interface RegistrationState {
  ids: string[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggle: (eventId: string) => void;
}

export const useRegistrationStore = create<RegistrationState>((set, get) => ({
  ids: [],
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const stored = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
      set((s) => ({ ids: Array.from(new Set([...stored, ...s.ids])), hydrated: true }));
    } catch {
      set({ hydrated: true });
    }
  },

  toggle: (eventId) => {
    const ids = get().ids.includes(eventId)
      ? get().ids.filter((id) => id !== eventId)
      : [...get().ids, eventId];
    set({ ids });
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => {
      // Non-fatal: the registration still holds for this session.
    });
  },
}));

export const selectIsRegistered = (eventId: string) => (s: RegistrationState) => s.ids.includes(eventId);

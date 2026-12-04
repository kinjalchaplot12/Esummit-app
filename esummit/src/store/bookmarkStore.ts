/**
 * Bookmarked events (Zustand + AsyncStorage). Not sensitive → AsyncStorage.
 * Loaded lazily the first time a screen calls `useBookmarks().hydrate()`.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'esummit_bookmarks';

interface BookmarkState {
  ids: string[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggle: (eventId: string) => void;
}

export const useBookmarkStore = create<BookmarkState>((set, get) => ({
  ids: [],
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const stored = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
      // Merge with anything toggled before hydration finished.
      set((s) => ({ ids: Array.from(new Set([...stored, ...s.ids])), hydrated: true }));
    } catch {
      set({ hydrated: true }); // corrupt / unavailable storage → start empty
    }
  },

  toggle: (eventId) => {
    const ids = get().ids.includes(eventId)
      ? get().ids.filter((id) => id !== eventId)
      : [...get().ids, eventId];
    set({ ids });
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => {
      // Non-fatal: the bookmark still holds for this session.
    });
  },
}));

export const selectIsBookmarked = (eventId: string) => (s: BookmarkState) => s.ids.includes(eventId);

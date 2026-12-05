/**
 * The user's pass (Zustand + AsyncStorage).
 *
 * The pass is cached in AsyncStorage so the Passes screen can render the QR
 * with no network (app spec §7.1). Nothing here is secret: the QR value is
 * shown on screen anyway, so AsyncStorage is fine.
 *
 * FAKE PURCHASE: `purchase()` makes a pass locally. When ticketing goes live it
 * is replaced by the web handoff + `GET /pass`, and `hydrate()` keeps serving
 * the cached copy when offline.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PassTier } from '../data/types';

const STORAGE_KEY = 'esummit_pass';

/** QR payload format from app spec §7.2: `ES1.<code>`. */
export const QR_PREFIX = 'ES1.';

export interface UserPass {
  /** Unique pass ID, e.g. "ES27-4K9P-X2MD". Encoded in the QR. */
  id: string;
  tierId: string;
  tierName: string;
  holderName: string;
  includes: string[];
  /** ISO datetime. */
  issuedAt: string;
}

interface PassState {
  pass: UserPass | null;
  hydrated: boolean;
  purchasing: boolean;
  hydrate: () => Promise<void>;
  purchase: (tier: PassTier, holderName: string) => Promise<void>;
}

// No 0/O/1/I so the ID reads cleanly when typed out at the gate.
const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomBlock = (len: number) =>
  Array.from({ length: len }, () => ID_CHARS[Math.floor(Math.random() * ID_CHARS.length)]).join('');

function makePassId(): string {
  return `ES27-${randomBlock(4)}-${randomBlock(4)}`;
}

function isUserPass(x: unknown): x is UserPass {
  if (!x || typeof x !== 'object') return false;
  const p = x as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.tierId === 'string' &&
    typeof p.tierName === 'string' &&
    typeof p.holderName === 'string' &&
    typeof p.issuedAt === 'string' &&
    Array.isArray(p.includes) &&
    p.includes.every((i) => typeof i === 'string')
  );
}

export const usePassStore = create<PassState>((set, get) => ({
  pass: null,
  hydrated: false,
  purchasing: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      // Keep a pass bought before hydration finished.
      set((s) => ({ pass: s.pass ?? (isUserPass(parsed) ? parsed : null), hydrated: true }));
    } catch {
      set({ hydrated: true }); // corrupt / unavailable storage → no pass
    }
  },

  purchase: async (tier, holderName) => {
    if (get().purchasing) return;
    set({ purchasing: true });
    // Stand-in for the payment round trip.
    await new Promise((r) => setTimeout(r, 900));
    const pass: UserPass = {
      id: makePassId(),
      tierId: tier.id,
      tierName: tier.name,
      holderName,
      includes: tier.includes,
      issuedAt: new Date().toISOString(),
    };
    set({ pass, purchasing: false });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pass)).catch(() => {
      // Non-fatal: the pass still shows this session, just not offline after restart.
    });
  },
}));

export const selectPass = (s: PassState) => s.pass;
export const selectPassHydrated = (s: PassState) => s.hydrated;
export const selectPurchasing = (s: PassState) => s.purchasing;

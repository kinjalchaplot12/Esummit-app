/**
 * Offline copy of the account's entry QR (mobile-api-v1.md §18.1).
 *
 * The QR never changes, so the last response is kept on the device and shown at the
 * gate even with no network. It's saved with the account id it belongs to, so a
 * different account never sees it, and it's deleted on sign-out. The QR holds a
 * random code, not personal details.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { EntryQrSchema, type EntryQr } from '../../lib/schemas';

const KEY = 'esummit_entry_qr';

export async function saveEntryQr(userId: string, qr: EntryQr): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ userId, qr }));
  } catch {
    // Non-fatal: the QR still shows now, just not offline later.
  }
}

/** The cached QR for this account, or null (none, someone else's, or unreadable). */
export async function loadEntryQr(userId: string): Promise<EntryQr | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { userId?: unknown; qr?: unknown };
    if (saved.userId !== userId) return null;
    const parsed = EntryQrSchema.safeParse(saved.qr);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** On sign-out. */
export async function clearEntryQr(): Promise<void> {
  await AsyncStorage.removeItem(KEY).catch(() => undefined);
}

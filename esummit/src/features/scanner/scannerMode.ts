/**
 * "Scanning for" (mobile-api-v1.md §18.2): the modes come from GET /scanner/access
 * (the gate first, then events). The last choice is remembered on the device; if it's
 * no longer offered (event hidden, access changed), fall back to the gate.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScanTarget } from '../../api/client';
import type { ScannerModeOption } from '../../lib/schemas';

const KEY = 'esummit_scanner_mode';

/** Stable id for an option: "GATE" or "EVENT:<eventId>". */
export function modeKey(o: Pick<ScannerModeOption, 'mode' | 'eventId'>): string {
  return o.mode === 'EVENT' && o.eventId ? `EVENT:${o.eventId}` : 'GATE';
}

/** "Gate entry" / "Event: Founders' 10". */
export function modeLabel(o: ScannerModeOption): string {
  return o.mode === 'GATE' ? 'Gate entry' : `Event: ${o.label}`;
}

export function toTarget(o: ScannerModeOption): ScanTarget | null {
  if (o.mode === 'GATE') return { mode: 'GATE' };
  return o.eventId ? { mode: 'EVENT', eventId: o.eventId } : null;
}

/** The saved choice if it's still offered, else the gate, else the first mode. */
export function pickMode(modes: ScannerModeOption[], saved: string | null): ScannerModeOption | null {
  const usable = modes.filter((m) => toTarget(m) !== null);
  return (
    usable.find((m) => modeKey(m) === saved) ?? usable.find((m) => m.mode === 'GATE') ?? usable[0] ?? null
  );
}

export async function loadSavedMode(): Promise<string | null> {
  return AsyncStorage.getItem(KEY).catch(() => null);
}

export async function saveMode(o: ScannerModeOption): Promise<void> {
  await AsyncStorage.setItem(KEY, modeKey(o)).catch(() => undefined);
}

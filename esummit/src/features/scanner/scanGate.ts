/**
 * The camera loop rule (mobile-api-v1.md §18.3, app-update-1.20 §3). `onBarcodeScanned`
 * fires many times a second, so:
 *   - a QR is checked ONCE while it stays in view; the same QR is checked again only
 *     after it has been out of view for about 3 seconds;
 *   - one request at a time: other codes are ignored while a check is running;
 *   - nothing is checked while a reason box is open, and whatever is in view then
 *     counts as already seen when it closes (so an undone entry isn't made again at once);
 *   - changing the mode forgets the last code.
 */

export const SEEN_AGAIN_AFTER_MS = 3000;

/** ready: may send · busy: a check is running · paused: a reason box is open. */
export type ScanState = 'ready' | 'busy' | 'paused';

export interface ScanGate {
  lastCode: string | null;
  /** When lastCode was last in front of the camera (ms). */
  lastSeen: number;
}

export function createScanGate(): ScanGate {
  return { lastCode: null, lastSeen: 0 };
}

/** Called for every camera read. True: send this code to the server now. */
export function shouldCheck(gate: ScanGate, code: string, now: number, state: ScanState): boolean {
  const stillInView = gate.lastCode === code && now - gate.lastSeen < SEEN_AGAIN_AFTER_MS;

  if (state === 'busy') {
    // Keep the one being checked "in view"; ignore anything else (it's checked once the result is back).
    if (gate.lastCode === code) gate.lastSeen = now;
    return false;
  }

  gate.lastCode = code;
  gate.lastSeen = now;
  if (state === 'paused') return false; // seen, but not checked
  return !stillInView;
}

/** Mode change: the next QR is checked even if it's the same one. */
export function forgetLastCode(gate: ScanGate): void {
  gate.lastCode = null;
  gate.lastSeen = 0;
}

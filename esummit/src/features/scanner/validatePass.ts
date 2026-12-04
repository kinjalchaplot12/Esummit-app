/**
 * Pass validation for the volunteer scanner.
 *
 * PLACEHOLDER: `validatePass` checks against the fake passes below and keeps
 * check-ins in memory (they reset when the app restarts). When the backend is
 * ready, replace the body of `validatePass` with a call to the check-in API
 * (`POST /api/app/v1/scan/batch`, app spec §7.7) and map its response to
 * `ScanResult`. Nothing else in the scanner needs to change.
 */

import { QR_PREFIX } from '../../store/passStore';

export type ScanStatus = 'valid' | 'already' | 'invalid';

export interface ScanResult {
  status: ScanStatus;
  /** Absent when the pass is invalid. */
  attendeeName?: string;
  tierName?: string;
  /** ISO datetime of the first check-in, for `already`. */
  checkedInAt?: string;
}

interface PlaceholderPass {
  id: string;
  holderName: string;
  tierName: string;
  /** ISO datetime if already checked in before this session. */
  checkedInAt: string | null;
}

// Encode any of these as `ES1.<id>` to test (e.g. "ES1.ES27-AAAA-0001").
const placeholderPasses: PlaceholderPass[] = [
  { id: 'ES27-AAAA-0001', holderName: 'Attendee Name 1', tierName: 'Pass Name 1', checkedInAt: null },
  { id: 'ES27-AAAA-0002', holderName: 'Attendee Name 2', tierName: 'Pass Name 2', checkedInAt: null },
  { id: 'ES27-AAAA-0003', holderName: 'Attendee Name 3', tierName: 'Pass Name 3', checkedInAt: '2027-02-12T09:30:00+05:30' },
];

/** Session check-ins: pass ID → ISO datetime. */
const checkIns = new Map<string, string>();

/**
 * Validate a scanned QR value and check the attendee in.
 * Async so the API version can drop in without touching callers.
 */
export async function validatePass(qrValue: string): Promise<ScanResult> {
  const value = qrValue.trim();
  if (!value.startsWith(QR_PREFIX)) return { status: 'invalid' };

  const id = value.slice(QR_PREFIX.length);
  const pass = placeholderPasses.find((p) => p.id === id);
  if (!pass) return { status: 'invalid' };

  const base = { attendeeName: pass.holderName, tierName: pass.tierName };
  const previous = checkIns.get(id) ?? pass.checkedInAt;
  if (previous) return { status: 'already', ...base, checkedInAt: previous };

  checkIns.set(id, new Date().toISOString());
  return { status: 'valid', ...base };
}

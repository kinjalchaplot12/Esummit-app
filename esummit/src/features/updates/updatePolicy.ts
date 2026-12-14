/**
 * When a downloaded update is switched on (EAS Update, docs/eas-update-guide.md).
 *
 * Updates download in the background and normally start the next time the app is
 * opened from scratch. If the app stays in memory for days, we also restart into the
 * update when it comes back after at least AWAY_MS in the background: by then nobody
 * is in the middle of a form or a scan. Never while it's open in front of the user.
 */

export const AWAY_MS = 10 * 60 * 1000;

export function shouldApplyOnResume(updateReady: boolean, backgroundSince: number | null, now: number): boolean {
  return updateReady && backgroundSince !== null && now - backgroundSince >= AWAY_MS;
}

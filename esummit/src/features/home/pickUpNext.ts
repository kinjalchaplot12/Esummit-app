/**
 * "Up next for you" — pure logic, unit-tested (ui-redesign-v2-spec.md §5 Home).
 *
 * Shows ONLY (a) events the signed-in user registered for and (b) speaker sessions.
 * The API has no event type, so a speaker session is an event whose name matches
 * one of this year's speakers' talkTitle, or contains a talk keyword below.
 */

import type { AppEvent } from '../events/model';
export function isSpeakerSession(event: Pick<AppEvent, 'category'>): boolean {
  return event.category === 'SPEAKER_SESSION';
}

export interface UpNextRow {
  event: AppEvent;
  kind: 'registered' | 'speaker';
  live: boolean;
}

export const UP_NEXT_LIMIT = 3;

export function pickUpNext(
  events: readonly AppEvent[],
  now: Date,
  signedIn: boolean,
): UpNextRow[] {
  const t = now.getTime();
  const rows: UpNextRow[] = [];
  for (const e of events) {
    if (e.dateTba || !e.startsAt || !e.startTime) continue;
    const start = e.startsAt.getTime();
    const end = (e.endsAt ?? e.startsAt).getTime();
    if (end <= t) continue;
    const registered = signedIn && e.isRegistered;
    const speaker = isSpeakerSession(e);
    if (!registered && !speaker) continue;
    rows.push({
      event: e,
      kind: registered ? 'registered' : 'speaker',
      live: start <= t && e.endsAt != null && t < e.endsAt.getTime(),
    });
  }
  return rows.sort((a, b) => a.event.startsAt!.getTime() - b.event.startsAt!.getTime()).slice(0, UP_NEXT_LIMIT);
}

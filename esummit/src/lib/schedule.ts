/**
 * Time maths for the summit schedule. Pure functions — pass `now` in so they
 * are testable. Event times come from the API as real instants (see
 * src/features/events/model.ts), so no time-zone guessing happens here.
 */

import type { AppEvent } from '../features/events/model';

/** "2027-02-12" (+ optional "HH:mm") → local Date. */
export function toLocalDate(isoDate: string, time = '00:00'): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

/** Events without an end time count as one hour long for "live" purposes. */
const DEFAULT_LENGTH_MS = 60 * 60_000;

export const eventStart = (e: AppEvent): Date | null => e.startsAt;
export const eventEnd = (e: AppEvent): Date | null =>
  e.endsAt ?? (e.startsAt ? new Date(e.startsAt.getTime() + DEFAULT_LENGTH_MS) : null);

export interface Countdown {
  days: number;
  hours: number;
  mins: number;
  secs: number;
  /** True once the target has been reached (all parts are 0). */
  done: boolean;
}

export function countdownTo(target: Date, now: Date): Countdown {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return { days: 0, hours: 0, mins: 0, secs: 0, done: true };
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
    done: false,
  };
}

export type ScheduleStatus = 'live' | 'next';

export interface ScheduledEvent {
  event: AppEvent;
  status: ScheduleStatus;
}

/**
 * Up to `limit` cards for "Happening now": the live event first (the one that
 * started most recently, if several overlap), then upcoming events in start
 * order. Events with no date (TBA) are left out. After the last event ends the
 * list is empty.
 */
export function happeningNow(events: AppEvent[], now: Date, limit = 2): ScheduledEvent[] {
  const t = now.getTime();
  const dated = events.filter((e) => e.startsAt !== null);
  const byStart = [...dated].sort((a, b) => a.startsAt!.getTime() - b.startsAt!.getTime());

  const live = byStart
    .filter((e) => e.startsAt!.getTime() <= t && t < eventEnd(e)!.getTime())
    .at(-1);
  const upcoming = byStart.filter((e) => e.startsAt!.getTime() > t);

  const result: ScheduledEvent[] = [];
  if (live) result.push({ event: live, status: 'live' });
  for (const e of upcoming) {
    if (result.length >= limit) break;
    result.push({ event: e, status: 'next' });
  }
  return result.slice(0, limit);
}

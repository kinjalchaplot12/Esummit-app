/**
 * Time maths for the summit schedule. Pure functions — pass `now` in so they
 * are testable. Dates and times are read as device-local time.
 */

import type { SummitEvent } from '../data/types';

/** "2027-02-12" (+ optional "HH:mm") → local Date. */
export function toLocalDate(isoDate: string, time = '00:00'): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export const eventStart = (e: SummitEvent): Date => toLocalDate(e.date, e.startTime);
export const eventEnd = (e: SummitEvent): Date => toLocalDate(e.date, e.endTime);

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
  event: SummitEvent;
  status: ScheduleStatus;
}

/**
 * Up to `limit` cards for "Happening now": the live event first (the one that
 * started most recently, if several overlap), then upcoming events in start
 * order. Before the summit there is nothing live, so every card is "next";
 * after the last event ends the list is empty.
 */
export function happeningNow(events: SummitEvent[], now: Date, limit = 2): ScheduledEvent[] {
  const t = now.getTime();
  const byStart = [...events].sort((a, b) => eventStart(a).getTime() - eventStart(b).getTime());

  const live = byStart
    .filter((e) => eventStart(e).getTime() <= t && t < eventEnd(e).getTime())
    .at(-1);
  const upcoming = byStart.filter((e) => eventStart(e).getTime() > t);

  const result: ScheduledEvent[] = [];
  if (live) result.push({ event: live, status: 'live' });
  for (const e of upcoming) {
    if (result.length >= limit) break;
    result.push({ event: e, status: 'next' });
  }
  return result.slice(0, limit);
}

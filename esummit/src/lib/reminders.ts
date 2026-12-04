/**
 * Which event reminders should exist right now. Pure, so it is unit-tested;
 * src/features/reminders turns the result into scheduled local notifications.
 */

import type { SummitEvent } from '../data/types';
import { eventStart } from './schedule';

/** Reminders fire this long before an event starts. */
export const REMINDER_LEAD_MINUTES = 15;
const LEAD_MS = REMINDER_LEAD_MINUTES * 60_000;

export interface ReminderPlan {
  eventId: string;
  fireAt: Date;
  title: string;
  body: string;
}

/**
 * One reminder per event in `eventIds` (bookmarked or registered — a set, so an
 * event that is both gets one reminder), timed `REMINDER_LEAD_MINUTES` before
 * it starts. Reminders whose time has already passed are left out.
 */
export function planReminders(events: SummitEvent[], eventIds: Iterable<string>, now: Date): ReminderPlan[] {
  const wanted = new Set(eventIds);
  return events
    .filter((e) => wanted.has(e.id))
    .map((e) => ({ event: e, fireAt: new Date(eventStart(e).getTime() - LEAD_MS) }))
    .filter(({ fireAt }) => fireAt.getTime() > now.getTime())
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
    .map(({ event, fireAt }) => ({
      eventId: event.id,
      fireAt,
      title: `${event.name} starts in ${REMINDER_LEAD_MINUTES} min`,
      body: `${event.startTime} · ${event.venue}`,
    }));
}

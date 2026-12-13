/**
 * Which event reminders should exist right now. Pure, so it is unit-tested;
 * src/features/reminders turns the result into scheduled local notifications.
 */

import { clock12, type AppEvent } from '../features/events/model';

/** Reminders fire this long before an event starts. */
export const REMINDER_LEAD_MINUTES = 15;
const LEAD_MS = REMINDER_LEAD_MINUTES * 60_000;

export interface ReminderPlan {
  /** The event's slug: reminders open /event/<slug>. */
  eventId: string;
  fireAt: Date;
  title: string;
  body: string;
}

/**
 * One reminder per event in `eventIds` (slugs of bookmarked or registered
 * events — a set, so an event that is both gets one reminder), timed
 * `REMINDER_LEAD_MINUTES` before it starts. Events with no date yet and
 * reminders whose time has already passed are left out.
 */
export function planReminders(events: AppEvent[], eventIds: Iterable<string>, now: Date): ReminderPlan[] {
  const wanted = new Set(eventIds);
  return events
    .filter((e) => wanted.has(e.slug) && e.startsAt !== null)
    .map((e) => ({ event: e, fireAt: new Date(e.startsAt!.getTime() - LEAD_MS) }))
    .filter(({ fireAt }) => fireAt.getTime() > now.getTime())
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
    .map(({ event, fireAt }) => ({
      eventId: event.slug,
      fireAt,
      title: `${event.name} starts in ${REMINDER_LEAD_MINUTES} min`,
      body: `${event.startTime ? clock12(event.startTime) : 'Today'}, ${event.venue}`,
    }));
}

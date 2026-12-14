/** Test fixtures: API events in India time, turned into AppEvents. */

import { toAppEvent, type AppEvent } from '../features/events/model';
import type { ApiEvent } from '../lib/schemas';

export function apiEvent(over: Partial<ApiEvent> & Pick<ApiEvent, 'slug'>): ApiEvent {
  return {
    id: over.slug,
    title: over.slug,
    description: '',
    date: '2027-01-15T04:00:00.000Z',
    endsAt: null,
    dateTba: false,
    location: 'Main Auditorium',
    bannerImageUrl: null,
    cardImageUrl: null,
    registrationEnabled: true,
    registrationStatus: 'OPEN',
    registrationOpensAt: null,
    registrationClosesAt: null,
    capacity: null,
    registeredCount: 0,
    isRegistered: false,
    registrationOpen: true,
    registrationMode: 'INDIVIDUAL_ONLY',
    minTeamSize: 1,
    maxTeamSize: 1,
    requiresSubmission: false,
    submissionDeadline: null,
    eligibleProfessions: [],
    track: 'MAIN',
    feature: 'NONE',
    registersElsewhere: false,
    ...over,
  };
}

/** "2027-01-15", "09:30" (India time) → ISO instant. */
export const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

/** A day of the summit, in start order, with one overlap (event-3 / event-4). */
export const scheduleEvents: AppEvent[] = [
  apiEvent({ slug: 'event-1', date: ist('2027-01-15', '09:30'), endsAt: ist('2027-01-15', '10:30') }),
  apiEvent({ slug: 'event-2', date: ist('2027-01-15', '11:00'), endsAt: ist('2027-01-15', '12:00') }),
  apiEvent({ slug: 'event-3', date: ist('2027-01-15', '12:30'), endsAt: ist('2027-01-15', '17:00') }),
  apiEvent({ slug: 'event-4', date: ist('2027-01-15', '14:00'), endsAt: ist('2027-01-15', '16:00') }),
  apiEvent({ slug: 'event-5', date: ist('2027-01-16', '10:00'), endsAt: null }),
  apiEvent({ slug: 'tba', date: '2099-01-01T00:00:00.000Z', dateTba: true }),
].map(toAppEvent);

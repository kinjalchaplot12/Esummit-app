import { scheduleEvents as events } from '../../test/events';
import { planReminders, REMINDER_LEAD_MINUTES } from '../reminders';

const [first, second] = events;
const beforeSummit = new Date('2027-01-01T00:00:00Z');

describe('planReminders', () => {
  it('schedules 15 minutes before each chosen event, soonest first', () => {
    const plans = planReminders(events, [second.slug, first.slug], beforeSummit);
    expect(plans.map((p) => p.eventId)).toEqual([first.slug, second.slug]);
    expect(first.startsAt!.getTime() - plans[0].fireAt.getTime()).toBe(REMINDER_LEAD_MINUTES * 60_000);
  });

  it('gives an event that is both bookmarked and registered one reminder', () => {
    expect(planReminders(events, [first.slug, first.slug], beforeSummit)).toHaveLength(1);
  });

  it('skips reminders whose time has passed', () => {
    const tenMinutesBefore = new Date(first.startsAt!.getTime() - 10 * 60_000);
    expect(planReminders(events, [first.slug], tenMinutesBefore)).toEqual([]);
  });

  it('ignores unknown slugs and events with no date yet', () => {
    expect(planReminders(events, ['nope', 'tba'], beforeSummit)).toEqual([]);
  });

  it('names the event, India time and venue', () => {
    const [plan] = planReminders(events, [first.slug], beforeSummit);
    expect(plan.title).toContain(first.name);
    expect(plan.body).toBe('9:30 AM, Main Auditorium');
  });
});

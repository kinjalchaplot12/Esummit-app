import { events } from '../../data/placeholder';
import { planReminders, REMINDER_LEAD_MINUTES } from '../reminders';
import { eventStart, toLocalDate } from '../schedule';

const [first, second] = [...events].sort((a, b) => eventStart(a).getTime() - eventStart(b).getTime());
const beforeSummit = toLocalDate('2027-01-01');

describe('planReminders', () => {
  it('schedules 15 minutes before each chosen event, soonest first', () => {
    const plans = planReminders(events, [second.id, first.id], beforeSummit);
    expect(plans.map((p) => p.eventId)).toEqual([first.id, second.id]);
    expect(eventStart(first).getTime() - plans[0].fireAt.getTime()).toBe(REMINDER_LEAD_MINUTES * 60_000);
  });

  it('gives an event that is both bookmarked and registered one reminder', () => {
    const plans = planReminders(events, [first.id, first.id], beforeSummit);
    expect(plans).toHaveLength(1);
  });

  it('skips reminders whose time has passed', () => {
    const tenMinutesBefore = new Date(eventStart(first).getTime() - 10 * 60_000);
    expect(planReminders(events, [first.id], tenMinutesBefore)).toEqual([]);
  });

  it('ignores ids that match no event', () => {
    expect(planReminders(events, ['nope'], beforeSummit)).toEqual([]);
  });

  it('names the event, time and venue', () => {
    const [plan] = planReminders(events, [first.id], beforeSummit);
    expect(plan.title).toContain(first.name);
    expect(plan.body).toBe(`${first.startTime} · ${first.venue}`);
  });
});

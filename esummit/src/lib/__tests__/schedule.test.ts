import { scheduleEvents as events, ist } from '../../test/events';
import { countdownTo, happeningNow } from '../schedule';

const at = (date: string, time: string) => new Date(ist(date, time));
const ids = (now: Date) => happeningNow(events, now).map((s) => `${s.event.slug}:${s.status}`);

describe('countdownTo', () => {
  it('splits the remaining time into parts', () => {
    const target = new Date('2027-01-15T00:00:00Z');
    const now = new Date('2027-01-13T22:58:50Z');
    expect(countdownTo(target, now)).toEqual({ days: 1, hours: 1, mins: 1, secs: 10, done: false });
  });

  it('clamps to zero once the target has passed', () => {
    const target = new Date('2027-01-15T00:00:00Z');
    expect(countdownTo(target, new Date('2027-01-16T00:00:00Z'))).toEqual({
      days: 0,
      hours: 0,
      mins: 0,
      secs: 0,
      done: true,
    });
  });
});

describe('happeningNow (India time)', () => {
  it('shows the next two events before the summit', () => {
    expect(ids(at('2026-12-04', '12:00'))).toEqual(['event-1:next', 'event-2:next']);
  });

  it('shows the live event, then the next one', () => {
    expect(ids(at('2027-01-15', '10:00'))).toEqual(['event-1:live', 'event-2:next']);
  });

  it('picks the most recently started event when several overlap', () => {
    expect(ids(at('2027-01-15', '15:00'))).toEqual(['event-4:live', 'event-5:next']);
  });

  it('treats the end time as exclusive', () => {
    expect(ids(at('2027-01-15', '10:30'))).toEqual(['event-2:next', 'event-3:next']);
  });

  it('counts an event with no end time as one hour long', () => {
    expect(ids(at('2027-01-16', '10:59'))).toEqual(['event-5:live']);
    expect(ids(at('2027-01-16', '11:00'))).toEqual([]);
  });

  it('never lists events whose date is to be announced', () => {
    expect(ids(at('2098-12-31', '00:00'))).toEqual([]);
  });
});

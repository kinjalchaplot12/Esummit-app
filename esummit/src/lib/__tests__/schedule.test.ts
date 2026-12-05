import { events } from '../../data/placeholder';
import { countdownTo, happeningNow, toLocalDate } from '../schedule';

const at = (date: string, time: string) => toLocalDate(date, time);
const ids = (now: Date) => happeningNow(events, now).map((s) => `${s.event.id}:${s.status}`);

describe('countdownTo', () => {
  it('splits the remaining time into parts', () => {
    const now = new Date(2027, 1, 10, 22, 58, 50);
    expect(countdownTo(toLocalDate('2027-02-12'), now)).toEqual({
      days: 1,
      hours: 1,
      mins: 1,
      secs: 10,
      done: false,
    });
  });

  it('clamps to zero once the target has passed', () => {
    const now = new Date(2027, 1, 13);
    expect(countdownTo(toLocalDate('2027-02-12'), now)).toEqual({
      days: 0,
      hours: 0,
      mins: 0,
      secs: 0,
      done: true,
    });
  });
});

describe('happeningNow', () => {
  it('shows the next two events before the summit', () => {
    expect(ids(at('2026-12-04', '12:00'))).toEqual(['event-1:next', 'event-2:next']);
  });

  it('shows the live event, then the next one', () => {
    expect(ids(at('2027-02-12', '10:00'))).toEqual(['event-1:live', 'event-2:next']);
  });

  it('picks the most recently started event when several overlap', () => {
    // event-3 (12:30–17:00) and event-4 (14:00–16:00) overlap
    expect(ids(at('2027-02-12', '15:00'))).toEqual(['event-4:live', 'event-5:next']);
  });

  it('treats the end time as exclusive', () => {
    expect(ids(at('2027-02-12', '10:30'))).toEqual(['event-2:next', 'event-3:next']);
  });

  it('is empty after the last event', () => {
    expect(ids(at('2027-02-14', '19:00'))).toEqual([]);
  });
});

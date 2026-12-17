import type { AppEvent } from '../../events/model';
import { isSpeakerSession, pickUpNext } from '../pickUpNext';

const at = (iso: string) => new Date(iso);
let n = 0;
const event = (over: Partial<AppEvent> = {}): AppEvent =>
  ({
    id: `e${++n}`,
    slug: `e${n}`,
    name: 'Genisys',
    dateTba: false,
    startsAt: at('2027-01-16T04:30:00Z'),
    endsAt: at('2027-01-16T06:30:00Z'),
    startTime: '10:00',
    isRegistered: false,
    venue: 'VLTC',
    ...over,
  }) as AppEvent;
const BEFORE = at('2027-01-15T00:00:00Z');

describe('isSpeakerSession', () => {
  it('uses the organiser-selected category only', () => {
    expect(isSpeakerSession({ category: 'SPEAKER_SESSION' })).toBe(true);
    expect(isSpeakerSession({ category: 'FLAGSHIP' })).toBe(false);
    expect(isSpeakerSession({ category: null })).toBe(false);
  });
});

describe('pickUpNext', () => {
  it('shows registered events when signed in', () => {
    const rows = pickUpNext([event({ isRegistered: true }), event()], BEFORE, true);
    expect(rows.map((r) => r.kind)).toEqual(['registered']);
  });

  it('shows speaker sessions', () => {
    const rows = pickUpNext([event({ category: 'SPEAKER_SESSION' }), event()], BEFORE, true);
    expect(rows.map((r) => r.kind)).toEqual(['speaker']);
  });

  it('marks an event that is both as registered', () => {
    const rows = pickUpNext([event({ category: 'SPEAKER_SESSION', isRegistered: true })], BEFORE, true);
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe('registered');
  });

  it('ignores registrations when signed out', () => {
    const rows = pickUpNext([event({ isRegistered: true }), event({ name: 'Keynote', category: 'SPEAKER_SESSION' })], BEFORE, false);
    expect(rows.map((r) => r.event.name)).toEqual(['Keynote']);
  });

  it('drops events that have ended (by end time, or start time when there is no end)', () => {
    const now = at('2027-01-16T07:00:00Z');
    const rows = pickUpNext(
      [
        event({ isRegistered: true }), // ended 06:30
        event({ isRegistered: true, endsAt: null, startsAt: at('2027-01-16T05:00:00Z') }), // started, no end
        event({ isRegistered: true, name: 'Later', startsAt: at('2027-01-16T08:00:00Z'), endsAt: null }),
      ],
      now,
      true,
    );
    expect(rows.map((r) => r.event.name)).toEqual(['Later']);
  });

  it('drops TBA events and events with no start time', () => {
    const rows = pickUpNext(
      [event({ isRegistered: true, dateTba: true, startsAt: null }), event({ isRegistered: true, startTime: null })],
      BEFORE,
      true,
    );
    expect(rows).toEqual([]);
  });

  it('marks an event live between its start and end', () => {
    const [row] = pickUpNext([event({ isRegistered: true })], at('2027-01-16T05:00:00Z'), true);
    expect(row.live).toBe(true);
    const [early] = pickUpNext([event({ isRegistered: true })], BEFORE, true);
    expect(early.live).toBe(false);
  });

  it('sorts by start time and returns at most 3', () => {
    const hours = [9, 7, 8, 6];
    const rows = pickUpNext(
      hours.map((h) => event({ name: `Talk ${h}`, category: 'SPEAKER_SESSION', startsAt: at(`2027-01-16T0${h}:00:00Z`), endsAt: null })),
      BEFORE,
      true,
    );
    expect(rows.map((r) => r.event.name)).toEqual(['Talk 6', 'Talk 7', 'Talk 8']);
  });
});

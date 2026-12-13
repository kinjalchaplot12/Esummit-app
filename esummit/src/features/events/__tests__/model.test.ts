import { apiEvent, ist } from '../../../test/events';
import { parseBlocks, parseInline, stripFormatting } from '../FormattedText';
import {
  clock12,
  dayLine,
  eligibilityLabel,
  eventStatusKind,
  teamSizeLabel,
  timeLabel,
  timeRange,
  toAppEvent,
  weekdayShortDate,
} from '../model';

describe('toAppEvent (India time)', () => {
  it('shows UTC instants in India time and finds the summit day', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', date: '2027-01-16T04:00:00.000Z', endsAt: ist('2027-01-16', '11:00') }));
    expect(e.istDate).toBe('2027-01-16');
    expect(timeLabel(e)).toBe('09:30 – 11:00');
    expect(e.day).toBe(1); // 16 Jan is Day 1
  });

  it('uses the India date, not the UTC date, near midnight', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', date: '2027-01-16T19:00:00.000Z' })); // 00:30 on the 17th in India
    expect(e.istDate).toBe('2027-01-17');
    expect(e.day).toBe(2); // 17 Jan is Day 2
  });

  it('ignores the placeholder date when the date is to be announced', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', dateTba: true }));
    expect([e.startsAt, e.istDate, e.day]).toEqual([null, null, null]);
    expect(timeLabel(e)).toBe('Time to be announced');
  });

  it('works out seats left and picks the card image first', () => {
    const e = toAppEvent(
      apiEvent({ slug: 'x', capacity: 60, registeredCount: 46, cardImageUrl: 'https://c', bannerImageUrl: 'https://b' }),
    );
    expect(e.seatsLeft).toBe(14);
    expect(e.image).toBe('https://c');
    expect(e.bannerImage).toBe('https://b');
  });

  it('describes who can join', () => {
    expect(eligibilityLabel([])).toBeNull();
    expect(eligibilityLabel(['SCHOOL_STUDENT'])).toBe('Only for school students');
    expect(eligibilityLabel(['COLLEGE_STUDENT', 'PROFESSIONAL'])).toBe('Only for college students and professionals');
  });
});

describe('FormattedText parsing (§3.1)', () => {
  it('splits headings, paragraphs, bullets and numbered lists', () => {
    const blocks = parseBlocks('# About\nLine one\nline two\n\n- a\n* b\n\n1. first\n2) second');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'bullets', 'numbered']);
  });

  it('turns marks into styles and keeps only safe links', () => {
    const spans = parseInline('**Bold** and *it* see [site](https://x.org) or [bad](javascript:alert(1))');
    expect(spans.find((s) => s.bold)?.text).toBe('Bold');
    expect(spans.find((s) => s.italic)?.text).toBe('it');
    expect(spans.find((s) => s.text === 'site')?.url).toBe('https://x.org');
    expect(spans.find((s) => s.text === 'bad')?.url).toBeUndefined();
  });

  it('never leaves raw marks in plain previews', () => {
    expect(stripFormatting('# Title\n**Bold** _x_ [link](https://a.b)')).toBe('Title Bold x link');
  });
});

describe('eventStatusKind (card status, first match wins)', () => {
  const base = {
    startsAt: new Date('2027-01-16T04:30:00Z'),
    endsAt: new Date('2027-01-16T06:30:00Z'),
    isRegistered: false,
    registrationOpen: false,
    dateTba: false,
  };
  const before = new Date('2027-01-10T00:00:00Z');

  it('is live between start and end, even if registered', () => {
    expect(eventStatusKind({ ...base, isRegistered: true }, new Date('2027-01-16T05:00:00Z'))).toBe('live');
    expect(eventStatusKind(base, new Date('2027-01-16T06:30:00Z'))).toBe('closed');
  });

  it('then registered, then open, then coming soon, then closed', () => {
    expect(eventStatusKind({ ...base, isRegistered: true, registrationOpen: true }, before)).toBe('registered');
    expect(eventStatusKind({ ...base, registrationOpen: true }, before)).toBe('open');
    expect(eventStatusKind({ ...base, dateTba: true, startsAt: null, endsAt: null }, before)).toBe('soon');
    expect(eventStatusKind(base, before)).toBe('closed');
  });
});

describe('clock12', () => {
  it('turns 24-hour India time into 12-hour', () => {
    expect(clock12('08:00')).toBe('8:00 AM');
    expect(clock12('00:15')).toBe('12:15 AM');
    expect(clock12('12:30')).toBe('12:30 PM');
    expect(clock12('15:05')).toBe('3:05 PM');
  });
});

describe('event page labels', () => {
  it('builds the day line', () => {
    expect(dayLine({ dateTba: false, istDate: '2027-01-16', day: 1 })).toBe('Day 1, Saturday 16 January');
    expect(dayLine({ dateTba: false, istDate: '2026-12-16', day: null })).toBe('Wednesday 16 December');
    expect(dayLine({ dateTba: true, istDate: null, day: null })).toBe('Date to be announced');
    expect(weekdayShortDate('2027-01-17')).toBe('Sunday 17 Jan');
  });

  it('builds the time range', () => {
    expect(timeRange({ startTime: '10:00', endTime: '13:00' })).toBe('10:00 AM to 1:00 PM');
    expect(timeRange({ startTime: '18:00', endTime: null })).toBe('6:00 PM');
    expect(timeRange({ startTime: null, endTime: null })).toBe('Time to be announced');
  });

  it('describes team size', () => {
    expect(teamSizeLabel({ registrationMode: 'INDIVIDUAL_ONLY', minTeamSize: 1, maxTeamSize: 1 })).toBe('Individual');
    expect(teamSizeLabel({ registrationMode: 'TEAM_ONLY', minTeamSize: 2, maxTeamSize: 4 })).toBe('Teams of 2 to 4');
    expect(teamSizeLabel({ registrationMode: 'TEAM_ONLY', minTeamSize: 3, maxTeamSize: 3 })).toBe('Teams of 3');
    expect(teamSizeLabel({ registrationMode: 'INDIVIDUAL_OR_TEAM', minTeamSize: 2, maxTeamSize: 4 })).toBe(
      'Alone or in teams of 2 to 4',
    );
  });
});

import { notificationTarget, timeAgo } from '../notificationModel';

describe('notificationTarget', () => {
  it('opens event links in the app', () => {
    expect(notificationTarget('/events/esummit27-genisys', 'https://x/events/esummit27-genisys')).toEqual({
      kind: 'event',
      slug: 'esummit27-genisys',
    });
    expect(notificationTarget('/schools/events/pitch-it/', null)).toEqual({ kind: 'event', slug: 'pitch-it' });
  });

  it('opens other links (including Campus Ambassador ones) in the browser', () => {
    expect(notificationTarget('/ca', 'https://esummit.ecellmnit.org.in/ca')).toEqual({
      kind: 'browser',
      url: 'https://esummit.ecellmnit.org.in/ca',
    });
    expect(notificationTarget('/events', 'https://esummit.ecellmnit.org.in/events')).toEqual({
      kind: 'browser',
      url: 'https://esummit.ecellmnit.org.in/events',
    });
  });

  it('does nothing without a link', () => {
    expect(notificationTarget(null, null)).toEqual({ kind: 'none' });
    expect(notificationTarget('/dashboard', 'javascript:alert(1)')).toEqual({ kind: 'none' });
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-12-14T10:00:00.000Z');
  it('reads like a person would say it', () => {
    expect(timeAgo('2026-12-14T09:59:40.000Z', now)).toBe('Just now');
    expect(timeAgo('2026-12-14T09:55:00.000Z', now)).toBe('5 min ago');
    expect(timeAgo('2026-12-14T07:00:00.000Z', now)).toBe('3 h ago');
    expect(timeAgo('2026-12-13T08:00:00.000Z', now)).toBe('Yesterday');
    expect(timeAgo('2026-12-03T10:15:00.000Z', now)).toBe('3 Dec');
    expect(timeAgo('2025-11-20T10:15:00.000Z', now)).toBe('20 Nov 2025');
  });
});

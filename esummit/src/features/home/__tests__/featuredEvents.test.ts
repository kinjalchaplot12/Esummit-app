import type { AppEvent } from '../../events/model';
import { pickFeaturedEvents } from '../featuredEvents';

const ev = (slug: string, iso: string | null): AppEvent =>
  ({ id: slug, slug, name: slug, startsAt: iso ? new Date(iso) : null }) as AppEvent;

describe('pickFeaturedEvents', () => {
  it('shows Genisys and Founders 10 when both are there', () => {
    const list = [
      ev('esummit27-catalyst', '2027-01-16T02:30:00Z'),
      ev('esummit27-founders-10', '2027-01-17T12:30:00Z'),
      ev('esummit27-genisys', '2027-01-16T02:30:00Z'),
    ];
    expect(pickFeaturedEvents(list).map((e) => e.slug)).toEqual(['esummit27-genisys', 'esummit27-founders-10']);
  });

  it('fills a missing one with the first, then the last, event by date', () => {
    const list = [ev('b', '2027-01-17T00:00:00Z'), ev('a', '2027-01-16T00:00:00Z'), ev('c', null)];
    expect(pickFeaturedEvents(list).map((e) => e.slug)).toEqual(['a', 'b']);
    expect(pickFeaturedEvents([ev('esummit27-genisys', '2027-01-16T00:00:00Z'), ev('x', '2027-01-17T00:00:00Z')]).map((e) => e.slug)).toEqual([
      'esummit27-genisys',
      'x',
    ]);
  });

  it('returns nothing for an empty list', () => {
    expect(pickFeaturedEvents([])).toEqual([]);
  });
});

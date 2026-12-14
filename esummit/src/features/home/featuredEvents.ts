/** Which two events the Home "Events" block shows. Pure, unit-tested. */

import type { AppEvent } from '../events/model';

/** Genisys and Founders' 10. */
export const FEATURED_EVENT_SLUGS = ['esummit27-genisys', 'esummit27-founders-10'] as const;

/** The two cards: featured slugs first, topped up with the first and last dated events. */
export function pickFeaturedEvents(events: readonly AppEvent[]): AppEvent[] {
  const picked = FEATURED_EVENT_SLUGS.map((slug) => events.find((e) => e.slug === slug)).filter(
    (e): e is AppEvent => e !== undefined,
  );
  const dated = events.filter((e) => e.startsAt).sort((a, b) => a.startsAt!.getTime() - b.startsAt!.getTime());
  for (const e of [dated[0], dated[dated.length - 1], ...events]) {
    if (picked.length >= 2) break;
    if (e && !picked.includes(e)) picked.push(e);
  }
  return picked.slice(0, 2);
}

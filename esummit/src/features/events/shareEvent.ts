/**
 * Sharing an event (e.g. on WhatsApp): the details plus the event's page on the
 * E-Summit website, so whoever gets it can open the event.
 *
 *   Main and BOTH events   https://esummit.ecellmnit.org.in/events/{slug}
 *   School Track events    https://esummit.ecellmnit.org.in/schools/events/{slug}
 *                          (/events/{slug} says "Event not found" for these)
 */

import ENV from '../../config/env';
import { formatShortDate } from '../../lib/format';
import type { ContentTrack } from '../../lib/schemas';

export function eventWebUrl(slug: string, track: ContentTrack): string {
  const base = ENV.WEBSITE_URL.replace(/\/+$/, '');
  const path = track === 'SCHOOLS' ? 'schools/events' : 'events';
  return `${base}/${path}/${encodeURIComponent(slug)}`;
}

export interface ShareableEvent {
  slug: string;
  name: string;
  track: ContentTrack;
  istDate: string | null;
  startTime: string | null;
  dateTba: boolean;
  venue: string;
}

/** "Genisys at E-Summit ’27\nSat, 16 Jan, 10:00, VLTC\nhttps://…/events/esummit27-genisys" */
export function eventShareMessage(e: ShareableEvent): string {
  const when =
    e.istDate && !e.dateTba
      ? [formatShortDate(e.istDate), e.startTime].filter(Boolean).join(', ')
      : 'Date to be announced';
  const venue = e.venue.trim();
  return [`${e.name} at E-Summit ’27`, venue ? `${when}, ${venue}` : when, eventWebUrl(e.slug, e.track)].join('\n');
}

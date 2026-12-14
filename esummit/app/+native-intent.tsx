/**
 * Incoming links (Expo Router "native intent"). A shared website event link, e.g.
 * https://esummit.ecellmnit.org.in/events/esummit27-genisys, opens that event's screen
 * (src/features/events/appLinks.ts). Every other link is handled as usual.
 */

import { appRouteForLink } from '../src/features/events/appLinks';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    return appRouteForLink(path) ?? path;
  } catch {
    return path; // never crash on a strange link
  }
}

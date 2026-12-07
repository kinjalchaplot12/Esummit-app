/**
 * Pure helpers for the server-driven Home layout: the built-in fallback,
 * time-window filtering and action-URL resolution. No React here, so it is
 * unit-tested directly.
 */

import { isAllowedActionUrl, type HomeLayout, type HomeSection } from './schema';

/** The built-in sections, used when nothing else is known. */
export const DEFAULT_HOME_LAYOUT: HomeLayout = {
  version: 1,
  sections: [
    { id: 'welcome', type: 'welcome' },
    { id: 'countdown', type: 'countdown' },
    { id: 'quick-links', type: 'quickLinks' },
    { id: 'happening-now', type: 'happeningNow' },
  ],
};

/** Sections whose visibility window contains `now`, minus ones the user dismissed. */
export function visibleSections(
  sections: HomeSection[],
  now: Date,
  dismissed: ReadonlySet<string> = new Set(),
): HomeSection[] {
  const t = now.getTime();
  return sections.filter((s) => {
    if (dismissed.has(s.id)) return false;
    if (s.visibleFrom && t < Date.parse(s.visibleFrom)) return false;
    if (s.visibleUntil && t >= Date.parse(s.visibleUntil)) return false;
    return true;
  });
}

/** Picks the layout to draw: server layout if it has sections, else the fallback. */
export function chooseLayout(layout: HomeLayout | null | undefined): HomeLayout {
  return layout && layout.sections.length > 0 ? layout : DEFAULT_HOME_LAYOUT;
}

export type ResolvedAction =
  | { kind: 'internal'; path: string }
  | { kind: 'external'; url: string };

export function resolveAction(url: string): ResolvedAction | null {
  if (!isAllowedActionUrl(url)) return null;
  return url.startsWith('/') ? { kind: 'internal', path: url } : { kind: 'external', url };
}

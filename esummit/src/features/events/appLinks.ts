/**
 * Website links that open in the app (Android App Links / iOS Universal Links, once the
 * website hosts the two files in docs/app-links-website-request.md).
 *
 *   https://esummit.ecellmnit.org.in/events/{slug}          → /event/{slug}
 *   https://esummit.ecellmnit.org.in/schools/events/{slug}  → /event/{slug}
 * Anything else is left as it is. Used by app/+native-intent.tsx.
 */

const HOSTS = new Set(['esummit.ecellmnit.org.in', 'www.esummit.ecellmnit.org.in']);
const EVENT_PATH = /^\/(?:schools\/)?events\/([^/?#]+)\/?(?:[?#].*)?$/;

/** The app route for an incoming link or path, or null when it isn't an event link. */
export function appRouteForLink(input: string): string | null {
  let path = input.trim();
  const full = /^https?:\/\/([^/?#]+)(.*)$/i.exec(path);
  if (full) {
    if (!HOSTS.has(full[1].toLowerCase())) return null;
    path = full[2] || '/';
  }
  const m = EVENT_PATH.exec(path);
  if (!m) return null;
  let slug: string;
  try {
    slug = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  return `/event/${encodeURIComponent(slug)}`;
}

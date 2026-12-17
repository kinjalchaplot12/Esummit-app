/**
 * Notifications (mobile-api-v1.md §13, mobile-app-guide.md §8): where a tap goes, and
 * how old each one is.
 *
 * Tapping: `/events/{slug}` or `/schools/events/{slug}` → that event in the app; `/ca…` →
 * the Campus Ambassador section; `/vote` and `/vote/{category}` → the in-app vote; anything else
 * → `url` in the browser; nothing to open → stay.
 */

export type NotificationTarget =
  | { kind: 'event'; slug: string }
  | { kind: 'ambassador' }
  | { kind: 'vote'; category: string | null }
  | { kind: 'browser'; url: string }
  | { kind: 'none' };

const EVENT_LINK = /^\/(?:schools\/)?events\/([^/?#]+)\/?(?:[?#].*)?$/;

export function notificationTarget(link?: string | null, url?: string | null): NotificationTarget {
  const m = link ? EVENT_LINK.exec(link.trim()) : null;
  if (m) return { kind: 'event', slug: decodeURIComponent(m[1]) };
  if (link && /^\/ca(?:[/?#]|$)/.test(link.trim())) return { kind: 'ambassador' };
  const vote = link ? /^\/vote(?:\/([^/?#]+))?\/?(?:[?#].*)?$/.exec(link.trim()) : null;
  if (vote) return { kind: 'vote', category: vote[1] ? decodeURIComponent(vote[1]) : null };
  if (url && /^https:\/\//i.test(url)) return { kind: 'browser', url };
  return { kind: 'none' };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Just now", "5 min ago", "3 h ago", "Yesterday", "12 Dec", "12 Dec 2025" (India dates). */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const diff = now.getTime() - then.getTime();
  if (Number.isNaN(diff)) return '';
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  if (h < 48) return 'Yesterday';
  // India date of `then`.
  const ist = new Date(then.getTime() + 330 * 60_000);
  const istNow = new Date(now.getTime() + 330 * 60_000);
  const label = `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]}`;
  return ist.getUTCFullYear() === istNow.getUTCFullYear() ? label : `${label} ${ist.getUTCFullYear()}`;
}

/**
 * Influencer Summit (mobile-app-guide.md §9A, mobile-api-v1.md §16): display rules and the
 * creator application form. The server enforces every voting rule; nothing here decides
 * who may vote.
 */

import type { Href } from 'expo-router';
import type { InfluencerApplicationInput, InfluencerPlatform, InfluencerProgram } from '../../lib/schemas';

/** "YouTube · @riyatech · 120K subscribers" (label, handle if set, followers + audience if set). */
export function platformLine(p: InfluencerPlatform): string {
  const label = p.label ?? p.name ?? p.platform;
  const followers = p.followers ? `${p.followers}${p.audience ? ` ${p.audience}` : ''}` : null;
  return [label, p.handle, followers].filter(Boolean).join(' · ');
}

/** First letters of the first and last word: "Riya Tech" → "RT". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0].charAt(0);
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}

const istDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

/** One plain line from `program.voting`. */
export function votingLine(p: Pick<InfluencerProgram, 'voting' | 'votingOpensAt' | 'votingClosesAt'>): string {
  if (p.voting === 'OPEN') return p.votingClosesAt ? `Voting is open until ${istDate(p.votingClosesAt)}.` : 'Voting is open.';
  if (p.voting === 'SOON') return p.votingOpensAt ? `Voting opens on ${istDate(p.votingOpensAt)}.` : 'Voting opens soon.';
  return 'Voting has closed.';
}

/** The next category after `current` (wrapping) that has no vote yet. */
export function nextUnvoted(categories: { slug: string; name: string; voted: boolean }[], current: string) {
  const i = categories.findIndex((c) => c.slug === current);
  for (let k = 1; k <= categories.length; k++) {
    const c = categories[(i + k) % categories.length];
    if (c && !c.voted && c.slug !== current) return c;
  }
  return null;
}

// ─── Apply form (§16.6) ──────────────────────────────────────────────────────

export const PLATFORMS: { key: string; label: string; placeholder: string; followersLabel: string }[] = [
  { key: 'INSTAGRAM', label: 'Instagram', placeholder: '@yourname', followersLabel: 'Followers' },
  { key: 'YOUTUBE', label: 'YouTube', placeholder: '@yourchannel or https://youtube.com/@…', followersLabel: 'Subscribers' },
  { key: 'X', label: 'X (Twitter)', placeholder: '@yourname', followersLabel: 'Followers' },
  { key: 'LINKEDIN', label: 'LinkedIn', placeholder: 'Profile link', followersLabel: 'Followers' },
  { key: 'FACEBOOK', label: 'Facebook', placeholder: 'Profile link', followersLabel: 'Followers' },
  { key: 'SNAPCHAT', label: 'Snapchat', placeholder: 'Username or link', followersLabel: 'Followers' },
  { key: 'THREADS', label: 'Threads', placeholder: '@yourname', followersLabel: 'Followers' },
  { key: 'MOJ_JOSH', label: 'Moj / Josh', placeholder: 'Profile link', followersLabel: 'Followers' },
  { key: 'OTHER', label: 'Other', placeholder: 'Profile link', followersLabel: 'Followers' },
];
export const MAX_PLATFORMS = 5;

export interface PlatformDraft {
  value: string;
  followers: string;
  name: string;
}

export interface ApplyDraft {
  displayName: string;
  bio: string;
  /** Ticked platforms in the order they were ticked. */
  platforms: string[];
  details: Record<string, PlatformDraft>;
  main: string | null;
  categoryId: string | null;
}

const FOLLOWERS = /^\d[\d,.]*\s*[KMLB]?\+?$/i;

/** Problems on one step (1 details, 2 platforms, 3 category), keyed by field. */
export function stepProblems(step: number, d: ApplyDraft, hasCategories: boolean): Record<string, string> {
  const out: Record<string, string> = {};
  if (step === 1) {
    const n = d.displayName.trim().length;
    if (n < 2 || n > 80) out.displayName = 'Enter the name you create under (2–80 characters).';
    const b = d.bio.trim().length;
    if (b < 20 || b > 500) out.bio = 'Write 20–500 characters about your content.';
  } else if (step === 2) {
    if (d.platforms.length === 0) out.platforms = 'Tick at least one platform.';
    if (d.platforms.length > MAX_PLATFORMS) out.platforms = `Pick up to ${MAX_PLATFORMS} platforms.`;
    for (const key of d.platforms) {
      const p = d.details[key] ?? { value: '', followers: '', name: '' };
      if (!p.value.trim()) out[`${key}.value`] = 'Enter your account ID or link.';
      if (key === 'OTHER' && !p.name.trim()) out[`${key}.name`] = "Enter the platform's name.";
      if (key === 'OTHER' && p.name.trim().length > 40) out[`${key}.name`] = 'Keep it under 40 characters.';
      if (p.followers.trim() && !FOLLOWERS.test(p.followers.trim())) out[`${key}.followers`] = 'Use a number like 45K, 1.2M or 12,000.';
    }
  } else if (step === 3 && hasCategories && !d.categoryId) {
    out.category = 'Pick a category.';
  }
  return out;
}

/** The request body, main platform first (§16.6). */
export function applicationBody(d: ApplyDraft, hasCategories: boolean): InfluencerApplicationInput {
  const main = d.main && d.platforms.includes(d.main) ? d.main : d.platforms[0];
  const ordered = [main, ...d.platforms.filter((k) => k !== main)].filter(Boolean) as string[];
  return {
    displayName: d.displayName.trim(),
    bio: d.bio.trim(),
    ...(hasCategories && d.categoryId ? { preferredCategoryId: d.categoryId } : {}),
    platforms: ordered.map((key) => {
      const p = d.details[key] ?? { value: '', followers: '', name: '' };
      return {
        platform: key,
        value: p.value.trim(),
        ...(p.followers.trim() ? { followers: p.followers.trim() } : {}),
        ...(key === 'OTHER' ? { name: p.name.trim() } : {}),
      };
    }),
  };
}

/** Which step a server error belongs to, from its field path or message. */
export function stepForError(path: string | null, message: string): number {
  if (path?.includes('displayName') || path?.includes('bio')) return 1;
  if (path?.includes('preferredCategoryId')) return 3;
  if (path?.includes('platforms') || PLATFORMS.some((p) => message.startsWith(p.label.split(' ')[0]))) return 2;
  return 0;
}

/** The Vote screen (app/vote/index.tsx). One constant, so typed-route quirks stay here. */
export const VOTE_HREF = '/vote' as Href;

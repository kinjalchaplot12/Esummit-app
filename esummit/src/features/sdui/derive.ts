/**
 * buildHomeLayout — turns real Mobile API v1 data into the Home section list.
 *
 * There is no layout endpoint (and the backend must not change), so the
 * "server-driven" part comes from data the server already controls
 * (mobile-app-guide.md §2):
 * Order: stage (welcome + countdown) → complete-profile banner → up next →
 * investors → speakers → sponsors → vote for creators → events.
 *   - Stage                    → its countdown bar hides once the summit starts (countdownVisible)
 *   - Complete-profile banner  → GET /users/me  onboardingCompleted: false
 *   - Up next for you          → registered events + speaker sessions (hides when empty)
 *   - Investors, Speakers, Sponsors → GET /investors, /speakers, /sponsors (hidden when empty)
 *   - Vote for creators card   → GET /influencers/categories  voting: OPEN (→ /vote in the app)
 *   - Events                   → two poster cards (live / next) + See all (hidden when none left)
 * Everything goes through HomeLayoutSchema, so link safety and length rules
 * still apply to server-provided values. Pure: unit-tested with fixed inputs.
 */

import { summit } from '../../data/placeholder';
import type { InfluencerOverview } from '../../lib/schemas';
import { istInstant, type AppEvent } from '../events/model';
import { HomeLayoutSchema, type HomeLayout } from './schema';

export interface HomeInputs {
  signedIn: boolean;
  /** null while unknown (signed out or not loaded). */
  onboardingCompleted: boolean | null;
  events?: AppEvent[];
  influencer?: InfluencerOverview;
}

/** The stage's countdown bar shows until midnight India time on day 1. */
export function countdownVisible(now: Date): boolean {
  return now.getTime() < istInstant(summit.startDate).getTime();
}

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

export function buildHomeLayout(input: HomeInputs): HomeLayout {
  const sections: unknown[] = [{ id: 'welcome', type: 'welcome' }];

  if (input.signedIn && input.onboardingCompleted === false) {
    sections.push({
      id: 'complete-profile',
      type: 'banner',
      tone: 'warning',
      title: 'Complete your profile',
      message: 'You need it once before you can register for events.',
      action: { label: 'Complete profile', url: '/complete-profile' },
    });
  }

  // Each of these hides itself when it has nothing to show.
  sections.push(
    { id: 'up-next', type: 'upNext' },
    { id: 'investors', type: 'investors' },
    { id: 'speakers', type: 'speakers' },
    { id: 'sponsors', type: 'sponsors' },
  );

  const program = input.influencer?.program;
  if (program?.voting === 'OPEN' && (input.influencer?.categories.length ?? 0) > 0) {
    sections.push({
      id: 'vote-creators',
      type: 'cta',
      title: 'Vote for your favourite creators',
      subtitle: program.tagline ? clip(program.tagline, 160) : 'Influencer Summit voting is open.',
      action: { label: 'Vote now', url: '/vote' }, // the in-app Vote screen (§16.8)
    });
  }

  sections.push({ id: 'events', type: 'events' });

  // Same parser a server layout would go through: unsafe links etc. are dropped.
  return HomeLayoutSchema.parse({ version: 1, sections });
}

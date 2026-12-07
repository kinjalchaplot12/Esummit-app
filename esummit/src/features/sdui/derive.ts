/**
 * buildHomeLayout — turns real Mobile API v1 data into the Home section list.
 *
 * There is no layout endpoint (and the backend must not change), so the
 * "server-driven" part comes from data the server already controls
 * (mobile-app-guide.md §2):
 *   - Complete-profile banner  → GET /users/me  onboardingCompleted: false
 *   - Countdown                → hidden once the summit starts
 *   - Registrations open card  → GET /events    registrationOpen on events
 *   - Buy your pass card       → GET /users/me/passes  hasActivePass: false (buyUrl)
 *   - Vote for creators card   → GET /influencers/categories  voting: OPEN (voteUrl)
 * Everything goes through HomeLayoutSchema, so link safety and length rules
 * still apply to server-provided values. Pure: unit-tested with fixed inputs.
 */

import { summit } from '../../data/placeholder';
import type { InfluencerOverview, MyPassesSummary } from '../../lib/schemas';
import { istInstant, type AppEvent } from '../events/model';
import { HomeLayoutSchema, type HomeLayout } from './schema';

export interface HomeInputs {
  signedIn: boolean;
  /** null while unknown (signed out or not loaded). */
  onboardingCompleted: boolean | null;
  events?: AppEvent[];
  passes?: MyPassesSummary;
  influencer?: InfluencerOverview;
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

  sections.push({
    id: 'countdown',
    type: 'countdown',
    visibleUntil: istInstant(summit.startDate).toISOString(),
  });

  const open = (input.events ?? []).filter((e) => e.registrationOpen && !e.isRegistered);
  if (open.length > 0) {
    sections.push({
      id: 'registrations-open',
      type: 'cta',
      title:
        open.length === 1
          ? clip(`Registration is open: ${open[0].name}`, 80)
          : `${open.length} events are open for registration`,
      subtitle: 'Register in the app with your E-Summit account.',
      action:
        open.length === 1
          ? { label: 'View event', url: `/event/${encodeURIComponent(open[0].slug)}` }
          : { label: 'Browse events', url: '/events' },
    });
  }

  if (input.signedIn && input.passes && !input.passes.hasActivePass) {
    sections.push({
      id: 'buy-pass',
      type: 'cta',
      title: 'Get your E-Summit ’27 pass',
      subtitle: 'Passes are bought on the website. They appear here right after.',
      action: { label: 'Buy a pass', url: input.passes.buyUrl },
    });
  }

  const program = input.influencer?.program;
  if (program?.voting === 'OPEN' && (input.influencer?.categories.length ?? 0) > 0) {
    sections.push({
      id: 'vote-creators',
      type: 'cta',
      title: 'Vote for your favourite creators',
      subtitle: program.tagline ? clip(program.tagline, 160) : 'Influencer Summit voting is open.',
      action: { label: 'Vote now', url: program.voteUrl },
    });
  }

  sections.push({ id: 'quick-links', type: 'quickLinks' }, { id: 'happening-now', type: 'happeningNow' });

  // Same parser a server layout would go through: unsafe links etc. are dropped.
  return HomeLayoutSchema.parse({ version: 1, sections });
}

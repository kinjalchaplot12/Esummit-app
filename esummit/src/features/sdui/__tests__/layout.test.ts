import type { AppEvent } from '../../events/model';
import { buildHomeLayout, countdownVisible } from '../derive';
import { chooseLayout, DEFAULT_HOME_LAYOUT, resolveAction, visibleSections } from '../layout';
import { HomeLayoutSchema, type HomeSection } from '../schema';

describe('HomeLayoutSchema', () => {
  it('keeps known sections in server order', () => {
    const layout = HomeLayoutSchema.parse({
      version: 1,
      sections: [
        { id: 'q', type: 'quickLinks' },
        { id: 'w', type: 'welcome' },
      ],
    });
    expect(layout.sections.map((s) => s.type)).toEqual(['quickLinks', 'welcome']);
  });

  it('drops unknown types and invalid sections instead of failing', () => {
    const layout = HomeLayoutSchema.parse({
      sections: [
        { id: 'a', type: 'sponsorCarousel' },
        { id: 'b', type: 'banner' }, // missing title
        { type: 'welcome' }, // missing id
        'garbage',
        { id: 'c', type: 'upNext' },
        { id: 'd', type: 'countdown' }, // removed in Redesign v2: now part of the stage
        { id: 'e', type: 'happeningNow' }, // replaced by upNext
      ],
    });
    expect(layout.sections).toEqual([{ id: 'c', type: 'upNext' }]);
    expect(layout.version).toBe(1);
  });

  it('applies banner defaults', () => {
    const [banner] = HomeLayoutSchema.parse({
      sections: [{ id: 'b', type: 'banner', title: 'Hello' }],
    }).sections;
    expect(banner).toMatchObject({ tone: 'info', dismissible: false });
  });

  it('rejects unsafe action URLs', () => {
    const layout = HomeLayoutSchema.parse({
      sections: [
        { id: 'x', type: 'cta', title: 'Bad', action: { label: 'Go', url: 'javascript:alert(1)' } },
        { id: 'y', type: 'cta', title: 'Bad', action: { label: 'Go', url: 'http://insecure.example' } },
        { id: 'z', type: 'cta', title: 'Good', action: { label: 'Go', url: '/speakers' } },
      ],
    });
    expect(layout.sections.map((s) => s.id)).toEqual(['z']);
  });

  it('keeps only the first of duplicate ids', () => {
    const layout = HomeLayoutSchema.parse({
      sections: [
        { id: 'dup', type: 'welcome' },
        { id: 'dup', type: 'upNext' },
      ],
    });
    expect(layout.sections).toEqual([{ id: 'dup', type: 'welcome' }]);
  });
});

describe('visibleSections', () => {
  const sections: HomeSection[] = [
    { id: 'always', type: 'welcome' },
    { id: 'later', type: 'upNext', visibleFrom: '2027-01-10T00:00:00+05:30' },
    { id: 'ended', type: 'quickLinks', visibleUntil: '2027-01-01T00:00:00Z' },
  ];

  it('filters by visibility window', () => {
    const ids = visibleSections(sections, new Date('2027-01-05T00:00:00Z')).map((s) => s.id);
    expect(ids).toEqual(['always']);
  });

  it('shows a section exactly at visibleFrom and hides it exactly at visibleUntil', () => {
    expect(visibleSections(sections, new Date('2027-01-09T18:30:00Z')).map((s) => s.id)).toContain('later');
    expect(visibleSections(sections, new Date('2027-01-01T00:00:00Z')).map((s) => s.id)).not.toContain('ended');
  });

  it('hides dismissed sections', () => {
    const ids = visibleSections(sections, new Date('2026-12-01T00:00:00Z'), new Set(['always']));
    expect(ids.map((s) => s.id)).toEqual(['ended']);
  });
});

describe('chooseLayout', () => {
  it('falls back to the default when missing or empty', () => {
    expect(chooseLayout(null)).toBe(DEFAULT_HOME_LAYOUT);
    expect(chooseLayout({ version: 1, sections: [] })).toBe(DEFAULT_HOME_LAYOUT);
  });
});

describe('resolveAction', () => {
  it('routes in-app paths and https links', () => {
    expect(resolveAction('/speakers')).toEqual({ kind: 'internal', path: '/speakers' });
    expect(resolveAction('https://ecellmnit.org')).toEqual({ kind: 'external', url: 'https://ecellmnit.org' });
  });

  it('rejects everything else', () => {
    expect(resolveAction('//evil.example')).toBeNull();
    expect(resolveAction('tel:123')).toBeNull();
    expect(resolveAction('javascript:alert(1)')).toBeNull();
  });
});

describe('buildHomeLayout (from API data)', () => {
  const event = (over: Partial<AppEvent>): AppEvent =>
    ({ id: 'e', slug: 'genisys', name: 'Genisys', registrationOpen: true, isRegistered: false, ...over }) as AppEvent;
  const ids = (input: Parameters<typeof buildHomeLayout>[0]) => buildHomeLayout(input).sections.map((s) => s.id);

  it('shows only the built-in sections for a signed-out visitor with no data', () => {
    expect(ids({ signedIn: false, onboardingCompleted: null })).toEqual([
      'welcome',
      'up-next',
      'investors',
      'speakers',
      'sponsors',
      'events',
    ]);
  });

  it('puts the complete-profile banner right after the stage, and events at the bottom', () => {
    const influencer = { program: { voting: 'OPEN' as const, voteUrl: 'https://esummit.ecellmnit.org.in/vote', tagline: null }, categories: [{ slug: 'tech' }] };
    expect(ids({ signedIn: true, onboardingCompleted: false, influencer })).toEqual([
      'welcome',
      'complete-profile',
      'up-next',
      'investors',
      'speakers',
      'sponsors',
      'vote-creators',
      'events',
    ]);
  });

  it('asks a signed-in user without a profile to complete it', () => {
    expect(ids({ signedIn: true, onboardingCompleted: false })).toContain('complete-profile');
    expect(ids({ signedIn: true, onboardingCompleted: true })).not.toContain('complete-profile');
  });

  it('no longer shows the registrations-open or buy-pass cards', () => {
    const open = buildHomeLayout({ signedIn: true, onboardingCompleted: true, events: [event({})] });
    expect(open.sections.map((s) => s.id)).not.toContain('registrations-open');
    expect(open.sections.map((s) => s.id)).not.toContain('buy-pass');
  });

  it('shows the vote card only while voting is open, opening the in-app vote', () => {
    const influencer = (voting: 'OPEN' | 'CLOSED', voteUrl = 'https://esummit.ecellmnit.org.in/vote') => ({
      program: { voting, voteUrl, tagline: null },
      categories: [{ slug: 'tech' }],
    });
    expect(ids({ signedIn: false, onboardingCompleted: null, influencer: influencer('OPEN') })).toContain('vote-creators');
    expect(ids({ signedIn: false, onboardingCompleted: null, influencer: influencer('CLOSED') })).not.toContain(
      'vote-creators',
    );
    // The server's voteUrl is never used: the card opens the app's own Vote screen.
    const card = buildHomeLayout({
      signedIn: false,
      onboardingCompleted: null,
      influencer: influencer('OPEN', 'javascript:alert(1)'),
    }).sections.find((s) => s.id === 'vote-creators');
    expect(card && 'action' in card ? card.action?.url : null).toBe('/vote');
  });

  it('hides the countdown bar once the summit starts (15 Jan 2027, India time), keeping the stage', () => {
    expect(countdownVisible(new Date('2027-01-14T18:29:00Z'))).toBe(true);
    expect(countdownVisible(new Date('2027-01-14T18:30:00Z'))).toBe(false);
    const after = visibleSections(buildHomeLayout({ signedIn: false, onboardingCompleted: null }).sections, new Date('2027-01-14T18:30:00Z'));
    expect(after.map((s) => s.id)).toContain('welcome');
  });
});

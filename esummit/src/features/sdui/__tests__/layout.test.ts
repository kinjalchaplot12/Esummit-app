import type { AppEvent } from '../../events/model';
import { buildHomeLayout } from '../derive';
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
        { id: 'c', type: 'countdown' },
      ],
    });
    expect(layout.sections).toEqual([{ id: 'c', type: 'countdown' }]);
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
        { id: 'dup', type: 'countdown' },
      ],
    });
    expect(layout.sections).toEqual([{ id: 'dup', type: 'welcome' }]);
  });
});

describe('visibleSections', () => {
  const sections: HomeSection[] = [
    { id: 'always', type: 'welcome' },
    { id: 'later', type: 'countdown', visibleFrom: '2027-01-10T00:00:00+05:30' },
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
      'countdown',
      'quick-links',
      'happening-now',
    ]);
  });

  it('asks a signed-in user without a profile to complete it', () => {
    expect(ids({ signedIn: true, onboardingCompleted: false })).toContain('complete-profile');
    expect(ids({ signedIn: true, onboardingCompleted: true })).not.toContain('complete-profile');
  });

  it('points at the one open event, or at the list when there are several', () => {
    const one = buildHomeLayout({ signedIn: false, onboardingCompleted: null, events: [event({})] });
    expect(one.sections.find((s) => s.id === 'registrations-open')).toMatchObject({
      action: { url: '/event/genisys' },
    });
    const two = buildHomeLayout({
      signedIn: false,
      onboardingCompleted: null,
      events: [event({}), event({ id: 'f', slug: 'f10' }), event({ id: 'g', slug: 'x', isRegistered: true })],
    });
    expect(two.sections.find((s) => s.id === 'registrations-open')).toMatchObject({
      title: '2 events are open for registration',
      action: { url: '/events' },
    });
  });

  it('offers a pass only to signed-in users without one', () => {
    const passes = { hasActivePass: false, buyUrl: 'https://esummit.ecellmnit.org.in/passes' };
    expect(ids({ signedIn: true, onboardingCompleted: true, passes })).toContain('buy-pass');
    expect(ids({ signedIn: true, onboardingCompleted: true, passes: { ...passes, hasActivePass: true } })).not.toContain(
      'buy-pass',
    );
  });

  it('shows the vote card only while voting is open, and drops unsafe links', () => {
    const influencer = (voting: 'OPEN' | 'CLOSED', voteUrl = 'https://esummit.ecellmnit.org.in/vote') => ({
      program: { voting, voteUrl, tagline: null },
      categories: [{ slug: 'tech' }],
    });
    expect(ids({ signedIn: false, onboardingCompleted: null, influencer: influencer('OPEN') })).toContain('vote-creators');
    expect(ids({ signedIn: false, onboardingCompleted: null, influencer: influencer('CLOSED') })).not.toContain(
      'vote-creators',
    );
    expect(
      ids({ signedIn: false, onboardingCompleted: null, influencer: influencer('OPEN', 'javascript:alert(1)') }),
    ).not.toContain('vote-creators');
  });

  it('hides the countdown once the summit starts (15 Jan 2027, India time)', () => {
    const layout = buildHomeLayout({ signedIn: false, onboardingCompleted: null });
    const before = visibleSections(layout.sections, new Date('2027-01-14T18:29:00Z')).map((s) => s.id);
    const after = visibleSections(layout.sections, new Date('2027-01-14T18:30:00Z')).map((s) => s.id);
    expect(before).toContain('countdown');
    expect(after).not.toContain('countdown');
  });
});

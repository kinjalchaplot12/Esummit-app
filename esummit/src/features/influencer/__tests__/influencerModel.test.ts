import {
  applicationBody,
  initials,
  nextUnvoted,
  platformLine,
  stepForError,
  stepProblems,
  votingLine,
  type ApplyDraft,
} from '../influencerModel';

describe('display', () => {
  it('formats the main platform line', () => {
    expect(
      platformLine({ platform: 'YOUTUBE', label: 'YouTube', handle: '@riyatech', followers: '120K', audience: 'subscribers' }),
    ).toBe('YouTube · @riyatech · 120K subscribers');
    expect(platformLine({ platform: 'OTHER', label: 'Josh', handle: null, followers: null })).toBe('Josh');
  });
  it('makes initials', () => {
    expect(initials('Riya Tech')).toBe('RT');
    expect(initials('Riya the Tech Girl')).toBe('RG');
    expect(initials('Riya')).toBe('R');
  });
  it('describes voting', () => {
    expect(votingLine({ voting: 'CLOSED' })).toBe('Voting has closed.');
    expect(votingLine({ voting: 'OPEN', votingClosesAt: '2027-01-10T18:29:00.000Z' })).toMatch(/^Voting is open until 10 Jan\.$/);
  });
  it('finds the next category without a vote', () => {
    const cats = [
      { slug: 'a', name: 'A', voted: true },
      { slug: 'b', name: 'B', voted: true },
      { slug: 'c', name: 'C', voted: false },
    ];
    expect(nextUnvoted(cats, 'a')?.slug).toBe('c');
    expect(nextUnvoted(cats, 'c')).toBeNull();
  });
});

describe('apply form', () => {
  const draft: ApplyDraft = {
    displayName: 'Riya Tech',
    bio: 'Honest phone and laptop reviews every week.',
    platforms: ['INSTAGRAM', 'YOUTUBE'],
    details: {
      INSTAGRAM: { value: '@riya.tech', followers: '', name: '' },
      YOUTUBE: { value: '@riyatech', followers: '120K', name: '' },
    },
    main: 'YOUTUBE',
    categoryId: 'cat1',
  };
  it('checks each step', () => {
    expect(stepProblems(1, draft, true)).toEqual({});
    expect(stepProblems(2, draft, true)).toEqual({});
    expect(stepProblems(3, draft, true)).toEqual({});
    expect(Object.keys(stepProblems(1, { ...draft, displayName: 'R', bio: 'short' }, true))).toEqual(['displayName', 'bio']);
    expect(stepProblems(2, { ...draft, platforms: [] }, true)).toEqual({ platforms: 'Tick at least one platform.' });
    expect(stepProblems(3, { ...draft, categoryId: null }, true)).toEqual({ category: 'Pick a category.' });
    expect(stepProblems(3, { ...draft, categoryId: null }, false)).toEqual({});
  });
  it('sends the main platform first', () => {
    const body = applicationBody(draft, true);
    expect(body.platforms.map((p) => p.platform)).toEqual(['YOUTUBE', 'INSTAGRAM']);
    expect(body.platforms[0]).toEqual({ platform: 'YOUTUBE', value: '@riyatech', followers: '120K' });
    expect(body.preferredCategoryId).toBe('cat1');
  });
  it('maps server errors to steps', () => {
    expect(stepForError('influencer.bio', 'Too short')).toBe(1);
    expect(stepForError(null, 'Instagram: the link must be on instagram.com.')).toBe(2);
    expect(stepForError('influencer.preferredCategoryId', 'Pick one')).toBe(3);
  });
});

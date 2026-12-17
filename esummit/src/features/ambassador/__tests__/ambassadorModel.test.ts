import { applicationProblems, nextTierLine, rankLabel, topLine, whatsAppShare } from '../ambassadorModel';

describe('ambassadorModel', () => {
  it('builds WhatsApp links', () => {
    expect(whatsAppShare('Hi there & more')).toEqual({
      app: 'whatsapp://send?text=Hi%20there%20%26%20more',
      web: 'https://wa.me/?text=Hi%20there%20%26%20more',
    });
  });
  it('describes the top places', () => {
    expect(topLine(true, 0, 5)).toBe("You're in the top 5 right now. Stay there until the programme ends to win.");
    expect(topLine(false, 1, 5)).toBe('Climb 1 place to reach the top 5');
    expect(topLine(false, 3, 10)).toBe('Climb 3 places to reach the top 10');
  });
  it('labels the rank', () => {
    expect(rankLabel(3, 48)).toBe('#3 of 48');
    expect(rankLabel(null, 48)).toBe('–');
  });
  it('describes the next tier', () => {
    expect(nextTierLine({ name: 'Gold', passesNeeded: 2, registrationsNeeded: 1 })).toBe(
      '2 more passes and 1 more registration to reach Gold',
    );
    expect(nextTierLine({ name: 'Gold', passesNeeded: 0, registrationsNeeded: 0 })).toBe('Next: Gold');
  });
  it('checks the application', () => {
    const ok = {
      college: 'MNIT Jaipur',
      city: 'Jaipur',
      phone: '+91 98765 43210',
      instagram: '@asha.v',
      motivation: 'I want to bring my whole college to E-Summit this year.',
    };
    expect(applicationProblems(ok)).toEqual({});
    expect(Object.keys(applicationProblems({ ...ok, college: 'M', phone: 'abc', instagram: ' ', motivation: 'short' })).sort()).toEqual([
      'college',
      'instagram',
      'motivation',
      'phone',
    ]);
  });
});

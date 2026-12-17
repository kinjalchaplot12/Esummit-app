import type { IssuablePass, PassQuote } from '../../../lib/schemas';
import { defaultPass, givenLine, parseAmount, passOptionLabel, quoteLine, teamLine } from '../givePassModel';

const pass = (id: string, extra: Partial<IssuablePass> = {}): IssuablePass => ({
  id,
  name: id,
  price: 499,
  perTeam: false,
  event: null,
  days: [],
  status: 'ON_SALE',
  hidden: false,
  left: null,
  ...extra,
});

describe('defaultPass', () => {
  const list = [
    pass('soldout', { left: 0 }),
    pass('genisys', { event: { id: 'ev1', title: 'Genisys' }, perTeam: true }),
    pass('main'),
  ];
  it("picks the event's own pass at that event", () => {
    expect(defaultPass(list, { mode: 'EVENT', eventId: 'ev1' })?.id).toBe('genisys');
  });
  it('picks the first on-sale pass with no event at the gate, skipping sold-out ones', () => {
    expect(defaultPass(list, { mode: 'GATE' })?.id).toBe('main');
  });
});

describe('labels', () => {
  it('describes a pass option', () => {
    expect(passOptionLabel(pass('E-Summit pass', { left: 412 }))).toBe('E-Summit pass, ₹499, 412 left');
    expect(passOptionLabel(pass('X', { left: 0 }))).toBe('X, ₹499, sold out');
    expect(passOptionLabel(pass('X', { status: 'TEMPORARILY_UNAVAILABLE' }))).toBe('X, ₹499, not on sale');
  });
  const q: PassQuote = {
    pass: { id: 'p', name: 'Genisys team pass', price: 1200, perTeam: true },
    team: { name: 'Team Nova', members: 3 },
    holders: ['Riya', 'Aman', 'Kabir'],
    code: { code: 'RAHUL27', label: '10% off', ambassador: true },
    discount: 120,
    amount: 1080,
  };
  it('describes a quote', () => {
    expect(quoteLine(q)).toBe('Price ₹1,200. Code RAHUL27 (10% off, Campus Ambassador): −₹120. To pay ₹1,080.');
    expect(teamLine(q)).toBe('Team pass for Team Nova: all 3 members get it (Riya, Aman, Kabir)');
  });
  it('confirms what was given', () => {
    expect(
      givenLine(
        { orderNumber: 'ES27-1', pass: { name: 'Genisys team pass' }, team: { name: 'Team Nova' }, holders: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] },
        'Riya',
      ),
    ).toBe('Given: Genisys team pass to Team Nova (2 people, ES27-1)');
    expect(givenLine({ orderNumber: 'ES27-2', pass: { name: 'E-Summit pass' }, holders: [] }, 'Riya')).toBe(
      'Given: E-Summit pass to Riya (ES27-2)',
    );
  });
  it('parses the amount', () => {
    expect(parseAmount('1,080')).toBe(1080);
    expect(parseAmount('0')).toBe(0);
    expect(parseAmount('12.5')).toBe(12.5);
    expect(parseAmount('12.555')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
});

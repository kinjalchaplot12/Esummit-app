import type { ContactPerson } from '../../../lib/schemas';
import { contactProblems, groupContactPeople, whatsAppUrl } from '../contactModel';

const p = (id: string, category: string | null, level: string | null = 'HEAD'): ContactPerson => ({
  id,
  name: id,
  category,
  level,
});

describe('groupContactPeople', () => {
  it('groups by category in first-appearance order, heads before managers', () => {
    const groups = groupContactPeople([
      p('a', 'Sponsorship'),
      p('b', 'Technical', 'MANAGER'),
      p('c', ' sponsorship  ', 'MANAGER'),
      p('d', null),
      p('e', 'Sponsorship'),
    ]);
    expect(groups.map((g) => g.title)).toEqual(['Sponsorship', 'Technical', 'Our team']);
    expect(groups[0].heads.map((x) => x.id)).toEqual(['a', 'e']);
    expect(groups[0].managers.map((x) => x.id)).toEqual(['c']);
    expect(groups[1].heads).toEqual([]);
    expect(groups[1].managers.map((x) => x.id)).toEqual(['b']);
  });
});

describe('whatsAppUrl', () => {
  it('adds 91 to 10-digit numbers', () => {
    expect(whatsAppUrl('98290 12345')).toBe('https://wa.me/919829012345');
    expect(whatsAppUrl('+91 98290-12345')).toBe('https://wa.me/919829012345');
    expect(whatsAppUrl('12')).toBeNull();
  });
});

describe('contactProblems', () => {
  const ok = { name: 'Riya', email: 'riya@example.com', phone: '', topic: 'EVENTS', message: 'Hello, a question here', signedIn: false };
  it('accepts a valid form', () => {
    expect(contactProblems(ok)).toEqual({});
  });
  it('flags each rule', () => {
    const out = contactProblems({ ...ok, name: 'R', email: 'nope', phone: '12', topic: null, message: 'short' });
    expect(Object.keys(out).sort()).toEqual(['email', 'message', 'name', 'phone', 'topic']);
  });
  it("doesn't need an email when signed in", () => {
    expect(contactProblems({ ...ok, email: '', signedIn: true })).toEqual({});
  });
});

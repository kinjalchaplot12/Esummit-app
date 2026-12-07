/**
 * Sign-up password rules (mobile-api-v1.md §2.7): 8–100 characters, with a
 * lowercase letter, an uppercase letter and a number.
 */

import { CIN_RE, isStrongPassword, PASSWORD_RULES, PHONE_RE } from '../schemas';

describe('isStrongPassword', () => {
  it('accepts a password meeting every rule, at both length limits', () => {
    expect(isStrongPassword('SecurePass123')).toBe(true);
    expect(isStrongPassword('Abcdefg1')).toBe(true);
    expect(isStrongPassword(`Ab1${'x'.repeat(97)}`)).toBe(true); // 100 characters
  });

  it.each([
    ['too short', 'Abc1234'],
    ['too long', `Ab1${'x'.repeat(98)}`],
    ['no uppercase', 'lowercase123'],
    ['no lowercase', 'UPPERCASE123'],
    ['no number', 'NoNumbersHere'],
  ])('rejects a password that is %s', (_, pw) => {
    expect(isStrongPassword(pw)).toBe(false);
  });

  it('reports each rule separately for the live checklist', () => {
    expect(PASSWORD_RULES.map((r) => r.test('abc'))).toEqual([false, true, false, false]);
  });
});

describe('form rules', () => {
  it('accepts phone numbers with spaces, + - and brackets', () => {
    expect(PHONE_RE.test('+91 98765 43210')).toBe(true);
    expect(PHONE_RE.test('(0141) 252-9087')).toBe(true);
    expect(PHONE_RE.test('call me')).toBe(false);
  });

  it('accepts only private limited CINs', () => {
    expect(CIN_RE.test('U72900RJ2024PTC012345')).toBe(true);
    expect(CIN_RE.test('U72900RJ2024PLC012345')).toBe(false); // public limited
    expect(CIN_RE.test('U72900RJ2024PTC01234')).toBe(false); // 20 characters
  });
});

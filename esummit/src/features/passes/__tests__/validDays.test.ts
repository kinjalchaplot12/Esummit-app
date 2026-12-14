import { dayCountLabel, validDaysLabel } from '../validDays';

describe('validDaysLabel', () => {
  it('shows a range within a month', () => {
    expect(validDaysLabel(['2027-01-17', '2027-01-16'])).toBe('16–17 Jan');
  });
  it('shows one day, a cross-month range, or nothing', () => {
    expect(validDaysLabel(['2027-01-16'])).toBe('16 Jan');
    expect(validDaysLabel(['2026-12-31', '2027-01-01'])).toBe('31 Dec – 1 Jan');
    expect(validDaysLabel([])).toBeNull();
  });
  it('counts days', () => {
    expect(dayCountLabel(1)).toBe('1 day');
    expect(dayCountLabel(2)).toBe('2 days');
  });
});

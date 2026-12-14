import { AWAY_MS, shouldApplyOnResume } from '../updatePolicy';

describe('shouldApplyOnResume', () => {
  const now = 1_000_000_000;
  it('restarts into a ready update after a long time away', () => {
    expect(shouldApplyOnResume(true, now - AWAY_MS, now)).toBe(true);
  });
  it('waits when the user only switched apps for a moment', () => {
    expect(shouldApplyOnResume(true, now - 30_000, now)).toBe(false);
  });
  it('does nothing without an update or a time in the background', () => {
    expect(shouldApplyOnResume(false, now - AWAY_MS * 3, now)).toBe(false);
    expect(shouldApplyOnResume(true, null, now)).toBe(false);
  });
});

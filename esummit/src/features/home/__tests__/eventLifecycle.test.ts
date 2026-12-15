import { countdownTo } from '../../../lib/schedule';
import { countdownNow, eventStageAt, stageForMode, summitStart } from '../eventLifecycle';

describe('E-Summit lifecycle in Asia/Kolkata', () => {
  test.each([
    ['2027-01-14T18:29:59.999Z', 'before'],
    ['2027-01-14T18:30:00.000Z', 'during'],
    ['2027-01-17T18:29:59.999Z', 'during'],
    ['2027-01-17T18:30:00.000Z', 'after'],
  ] as const)('%s is %s', (instant, expected) => {
    expect(eventStageAt(new Date(instant))).toBe(expected);
  });

  it('keeps the development preview separate from the real date', () => {
    const now = new Date('2027-01-18T00:00:00Z');
    expect(stageForMode(now, 'auto')).toBe('after');
    if (__DEV__) {
      expect(stageForMode(now, 'before')).toBe('before');
      expect(stageForMode(now, 'during')).toBe('during');
      expect(stageForMode(now, 'after')).toBe('after');
      const selectedAt = now;
      expect(countdownTo(summitStart, countdownNow(now, 'before', selectedAt))).toMatchObject({
        days: 2, hours: 0, mins: 0, secs: 0, done: false,
      });
      expect(countdownTo(summitStart, countdownNow(new Date(now.getTime() + 1000), 'before', selectedAt))).toMatchObject({
        days: 1, hours: 23, mins: 59, secs: 59,
      });
    }
  });
});

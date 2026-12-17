import type { AppEvent } from '../model';
import { eventGroup } from '../groups';

const event = (category: string | null) => ({ category } as AppEvent);

test('organiser categories map to the four event sections, including unknown values', () => {
  expect(eventGroup(event('FLAGSHIP'))).toBe('flagship');
  expect(eventGroup(event('SPEAKER_SESSION'))).toBe('speaker');
  expect(eventGroup(event('FUN'))).toBe('fun');
  expect(eventGroup(event(null))).toBe('other');
  expect(eventGroup(event('FUTURE_CATEGORY'))).toBe('other');
});

import { summit } from '../../data/placeholder';
import { istInstant } from '../events/model';

export type EventStage = 'before' | 'during' | 'after';
export type StageMode = 'auto' | EventStage;

const start = istInstant(summit.startDate);
// The end date is inclusive in India. Midnight on the following day ends the summit.
const end = new Date(istInstant(summit.endDate).getTime() + 24 * 60 * 60 * 1000);

export function eventStageAt(now: Date): EventStage {
  if (now.getTime() < start.getTime()) return 'before';
  if (now.getTime() < end.getTime()) return 'during';
  return 'after';
}

export function stageForMode(now: Date, mode: StageMode): EventStage {
  return __DEV__ && mode !== 'auto' ? mode : eventStageAt(now);
}

/** A running countdown for preview mode, without altering the actual summit dates. */
export function countdownNow(now: Date, mode: StageMode, selectedAt: Date): Date {
  if (__DEV__ && mode === 'before') {
    return new Date(start.getTime() - 2 * 24 * 60 * 60 * 1000 + now.getTime() - selectedAt.getTime());
  }
  return now;
}

export const summitStart = start;

import type { AppEvent } from './model';

export type EventGroup = 'flagship' | 'speaker' | 'fun' | 'other';

export function eventGroup(event: AppEvent): EventGroup {
  switch (event.category) {
    case 'FLAGSHIP': return 'flagship';
    case 'SPEAKER_SESSION': return 'speaker';
    case 'FUN': return 'fun';
    default: return 'other';
  }
}

/**
 * EventReminders — renders nothing. Mounted once in the root layout (after the
 * navigator exists) to:
 *   1. keep a reminder 15 min before every bookmarked or registered event, re-syncing
 *      whenever either list or the event data changes;
 *   2. open the event when the user taps its reminder (warm start and cold start).
 */

import { useEffect, useMemo, useRef } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEventsQuery } from '../../data/queries';
import { planReminders } from '../../lib/reminders';
import { useBookmarkStore } from '../../store/bookmarkStore';
import { useRegistrationStore } from '../../store/registrationStore';
import {
  configureReminderHandler,
  eventIdFromResponse,
  remindersSupported,
  syncReminders,
} from './reminderService';

configureReminderHandler();

export function EventReminders(): null {
  const { data: events } = useEventsQuery();
  const savedIds = useBookmarkStore((s) => s.ids);
  const savedReady = useBookmarkStore((s) => s.hydrated);
  const hydrateBookmarks = useBookmarkStore((s) => s.hydrate);
  const registeredIds = useRegistrationStore((s) => s.ids);
  const registeredReady = useRegistrationStore((s) => s.hydrated);
  const hydrateRegistrations = useRegistrationStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateBookmarks();
    void hydrateRegistrations();
  }, [hydrateBookmarks, hydrateRegistrations]);

  // Stable key so re-renders with the same ids do not trigger a sync.
  const idsKey = useMemo(
    () => Array.from(new Set([...savedIds, ...registeredIds])).sort().join(','),
    [savedIds, registeredIds],
  );

  useEffect(() => {
    // Wait for both stores: syncing early would cancel reminders for ids not loaded yet.
    if (!events || !savedReady || !registeredReady) return;
    void syncReminders(planReminders(events, idsKey ? idsKey.split(',') : [], new Date()));
  }, [events, idsKey, savedReady, registeredReady]);

  // Tap on a reminder → its event.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!remindersSupported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const eventId = eventIdFromResponse(response);
      if (!response || !eventId) return;
      const key = `${response.notification.request.identifier}@${response.notification.date}`;
      if (handled.current === key) return;
      handled.current = key;
      router.push(`/event/${eventId}`);
    };
    // Cold start: the tap that launched the app.
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);

  return null;
}

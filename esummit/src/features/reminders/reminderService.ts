/**
 * Local "starts in 15 minutes" notifications for bookmarked / registered events.
 *
 * Reminders are kept in step with a plan (see lib/reminders.ts): each one has
 * the identifier `event-reminder:<eventId>`, so syncing cancels reminders that
 * are no longer wanted (unbookmarked, unregistered, rescheduled) and schedules
 * missing ones, without touching any other notification the app may own.
 *
 * Permission is asked for only when there is a first reminder to schedule.
 * Web has no local scheduling, so everything here is a no-op there.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { ReminderPlan } from '../../lib/reminders';
import { colors } from '../../theme';

const ID_PREFIX = 'event-reminder:';
const ANDROID_CHANNEL = 'event-reminders';
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Show reminders as banners even while the app is open. Call once at startup. */
export function configureReminderHandler(): void {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  // Android 13+ only shows the permission prompt once a channel exists.
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
    name: 'Event reminders',
    description: 'A heads-up 15 minutes before events you saved or registered for.',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: colors.primary,
  });
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted || asked.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

async function applyPlan(plans: ReminderPlan[]): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ours = new Map(
    scheduled
      .filter((n) => n.identifier.startsWith(ID_PREFIX))
      .map((n) => [n.identifier, n.content.data?.fireAt]),
  );
  const wanted = new Map(plans.map((p) => [ID_PREFIX + p.eventId, p]));

  // Drop reminders that are no longer wanted or whose time moved.
  const stale = [...ours.keys()].filter((id) => wanted.get(id)?.fireAt.getTime() !== ours.get(id));
  await Promise.all(stale.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  stale.forEach((id) => ours.delete(id));

  const missing = [...wanted].filter(([id]) => !ours.has(id));
  if (missing.length === 0) return;

  await ensureAndroidChannel();
  if (!(await ensurePermission())) return;

  for (const [identifier, plan] of missing) {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: plan.title,
        body: plan.body,
        sound: 'default',
        data: { eventId: plan.eventId, fireAt: plan.fireAt.getTime() },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: plan.fireAt,
        channelId: ANDROID_CHANNEL,
      },
    });
  }
}

// Syncs run one at a time so quick toggles cannot interleave cancels and schedules.
let queue: Promise<void> = Promise.resolve();

export function syncReminders(plans: ReminderPlan[]): Promise<void> {
  if (!supported) return Promise.resolve();
  queue = queue
    .then(() => applyPlan(plans))
    .catch(() => {
      // Non-fatal: reminders are a convenience; the next sync retries.
    });
  return queue;
}

/** Event id carried by a reminder the user tapped, or null for any other notification. */
export function eventIdFromResponse(response: Notifications.NotificationResponse | null): string | null {
  if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return null;
  const { identifier, content } = response.notification.request;
  if (!identifier.startsWith(ID_PREFIX)) return null;
  const eventId = content.data?.eventId;
  return typeof eventId === 'string' ? eventId : null;
}

export { supported as remindersSupported };

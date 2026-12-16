import { formatOrdinal } from "@/lib/dates";
import { generateId } from "@/lib/utils";
import type {
  ComputedReminder,
  NotificationHistoryItem,
  ReminderPreferences,
} from "@/types/wishly";

export type BrowserNotificationPermission =
  | NotificationPermission
  | "unsupported";

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export function buildReminderNotificationContent(reminder: ComputedReminder): {
  title: string;
  body: string;
} {
  const { contact, occasion, daysUntilOccasion, turningAgeOrYear } = reminder;

  let milestone = "";
  if (turningAgeOrYear !== undefined && turningAgeOrYear > 0) {
    if (occasion.type === "birthday") {
      milestone = ` (turning ${turningAgeOrYear})`;
    } else {
      milestone = ` (${formatOrdinal(turningAgeOrYear)})`;
    }
  }

  const whenText =
    daysUntilOccasion === 0
      ? "is today!"
      : daysUntilOccasion === 1
      ? "is tomorrow!"
      : `is in ${daysUntilOccasion} days`;

  return {
    title: `${contact.name}'s ${occasion.label}${milestone}`,
    body: `${contact.name}'s ${occasion.label.toLowerCase()} ${whenText} Don't forget to send your wishes!`,
  };
}

export function triggerBrowserNotification(
  title: string,
  body: string,
  tag?: string
): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (window.Notification.permission !== "granted") {
    return false;
  }
  try {
    new window.Notification(title, {
      body,
      tag,
      icon: "/favicon.ico",
    });
    return true;
  } catch {
    return false;
  }
}

export function evaluateDueNotifications(
  dueReminders: ComputedReminder[],
  existingHistory: NotificationHistoryItem[],
  prefs: ReminderPreferences
): NotificationHistoryItem[] {
  if (!prefs.inAppAlertsEnabled && !prefs.browserNotificationsEnabled) {
    return [];
  }

  const sentKeys = new Set(existingHistory.map((item) => item.reminderKey));
  const newlyTriggered: NotificationHistoryItem[] = [];

  for (const reminder of dueReminders) {
    if (sentKeys.has(reminder.id)) continue;

    const { title, body } = buildReminderNotificationContent(reminder);
    let browserSent = false;

    if (prefs.browserNotificationsEnabled) {
      browserSent = triggerBrowserNotification(title, body, reminder.id);
    }

    if (browserSent || prefs.inAppAlertsEnabled) {
      const channel: NotificationHistoryItem["channel"] =
        browserSent && prefs.inAppAlertsEnabled
          ? "both"
          : browserSent
          ? "browser"
          : "in-app";

      newlyTriggered.push({
        id: generateId("notif"),
        reminderKey: reminder.id,
        occasionId: reminder.occasion.id,
        contactId: reminder.contact.id,
        title,
        body,
        triggeredAt: new Date().toISOString(),
        read: false,
        channel,
      });
      sentKeys.add(reminder.id);
    }
  }

  return newlyTriggered;
}

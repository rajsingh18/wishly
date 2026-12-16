import type {
  CompletedReminder,
  Contact,
  NotificationHistoryItem,
  Occasion,
  ReminderPreferences,
  SnoozedReminder,
  UIPreferences,
  WishlyData,
} from "@/types/wishly";
import type { ContactInput } from "@/hooks/use-wishly";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) detail = body.error;
      else if (body?.detail) detail = body.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export const wishlyApi = {
  health: () => request<{ ok: boolean; engine: string }>("/health/"),

  bootstrap: () => request<WishlyData>("/bootstrap/"),

  createContact: (input: ContactInput & { id?: string }) =>
    request<{ contact: Contact; occasions: Occasion[] }>("/contacts/", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateContact: (contactId: string, input: ContactInput) =>
    request<{ contact: Contact; occasions: Occasion[] }>(
      `/contacts/${encodeURIComponent(contactId)}/`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      }
    ),

  deleteContact: (contactId: string) =>
    request<{ deleted: boolean }>(
      `/contacts/${encodeURIComponent(contactId)}/`,
      {
        method: "DELETE",
      }
    ),

  completeReminder: (payload: {
    id: string;
    occasionId: string;
    contactId: string;
    occurrenceDate: string;
    offsetDays: number;
  }) =>
    request<CompletedReminder>("/reminders/complete/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  uncompleteReminder: (reminderId: string) =>
    request<{ deleted: boolean }>(
      `/reminders/complete/${encodeURIComponent(reminderId)}/`,
      {
        method: "DELETE",
      }
    ),

  snoozeReminder: (payload: { id: string; snoozedUntil: string }) =>
    request<SnoozedReminder>("/reminders/snooze/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateReminderPreferences: (prefs: Partial<ReminderPreferences>) =>
    request<ReminderPreferences>("/preferences/reminders/", {
      method: "PATCH",
      body: JSON.stringify(prefs),
    }),

  updateUIPreferences: (prefs: Partial<UIPreferences>) =>
    request<UIPreferences>("/preferences/ui/", {
      method: "PATCH",
      body: JSON.stringify(prefs),
    }),

  batchNotifications: (items: NotificationHistoryItem[]) =>
    request<{ created: NotificationHistoryItem[] }>("/notifications/batch/", {
      method: "POST",
      body: JSON.stringify({ items }),
    }),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(
      `/notifications/${encodeURIComponent(id)}/read/`,
      {
        method: "PATCH",
      }
    ),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>("/notifications/read-all/", {
      method: "POST",
    }),

  clearNotifications: () =>
    request<{ cleared: boolean }>("/notifications/clear/", {
      method: "DELETE",
    }),

  importData: (data: WishlyData, mode: "merge" | "replace" = "merge") =>
    request<WishlyData>(`/import/?mode=${mode}`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  clearAll: () =>
    request<WishlyData>("/clear-all/", {
      method: "POST",
    }),
};

import { format } from "date-fns";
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

export const WISHLY_STORAGE_KEY = "wishly_app_data_v1";
export const CURRENT_DATA_VERSION = 1;

export const DEFAULT_REMINDER_PREFERENCES: ReminderPreferences = {
  defaultOffsets: [30, 7, 3, 1, 0],
  customOffsets: [],
  browserNotificationsEnabled: false,
  inAppAlertsEnabled: true,
  checkIntervalMinutes: 15,
};

export const DEFAULT_UI_PREFERENCES: UIPreferences = {
  theme: "light",
  sidebarCollapsed: false,
  calendarView: "month",
};

export function createDefaultWishlyData(): WishlyData {
  return {
    version: CURRENT_DATA_VERSION,
    contacts: [],
    occasions: [],
    reminderPreferences: { ...DEFAULT_REMINDER_PREFERENCES },
    completedReminders: [],
    snoozedReminders: [],
    notificationHistory: [],
    uiPreferences: { ...DEFAULT_UI_PREFERENCES },
  };
}

function sanitizeArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function sanitizeNumberArray(val: unknown, fallback: number[]): number[] {
  if (!Array.isArray(val)) return fallback;
  const cleaned = val
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 365);
  return Array.from(new Set(cleaned)).sort((a, b) => b - a);
}

export function sanitizeWishlyData(raw: unknown): WishlyData {
  const defaults = createDefaultWishlyData();
  if (!raw || typeof raw !== "object") return defaults;

  const obj = raw as Record<string, unknown>;

  const contacts = sanitizeArray<Contact>(obj.contacts).filter(
    (c) => c && typeof c.id === "string" && typeof c.name === "string"
  );
  const contactIds = new Set(contacts.map((c) => c.id));

  const occasions = sanitizeArray<Occasion>(obj.occasions).filter(
    (o) =>
      o &&
      typeof o.id === "string" &&
      typeof o.contactId === "string" &&
      contactIds.has(o.contactId) &&
      typeof o.month === "number" &&
      typeof o.day === "number"
  );

  const rawPrefs =
    obj.reminderPreferences && typeof obj.reminderPreferences === "object"
      ? (obj.reminderPreferences as Record<string, unknown>)
      : {};

  const reminderPreferences: ReminderPreferences = {
    defaultOffsets: sanitizeNumberArray(
      rawPrefs.defaultOffsets,
      DEFAULT_REMINDER_PREFERENCES.defaultOffsets
    ),
    customOffsets: sanitizeNumberArray(
      rawPrefs.customOffsets,
      DEFAULT_REMINDER_PREFERENCES.customOffsets
    ),
    browserNotificationsEnabled:
      typeof rawPrefs.browserNotificationsEnabled === "boolean"
        ? rawPrefs.browserNotificationsEnabled
        : DEFAULT_REMINDER_PREFERENCES.browserNotificationsEnabled,
    inAppAlertsEnabled:
      typeof rawPrefs.inAppAlertsEnabled === "boolean"
        ? rawPrefs.inAppAlertsEnabled
        : DEFAULT_REMINDER_PREFERENCES.inAppAlertsEnabled,
    checkIntervalMinutes:
      typeof rawPrefs.checkIntervalMinutes === "number" &&
      rawPrefs.checkIntervalMinutes >= 1 &&
      rawPrefs.checkIntervalMinutes <= 1440
        ? rawPrefs.checkIntervalMinutes
        : DEFAULT_REMINDER_PREFERENCES.checkIntervalMinutes,
  };

  const rawUi =
    obj.uiPreferences && typeof obj.uiPreferences === "object"
      ? (obj.uiPreferences as Record<string, unknown>)
      : {};

  const uiPreferences: UIPreferences = {
    theme:
      rawUi.theme === "light" ||
      rawUi.theme === "dark" ||
      rawUi.theme === "system"
        ? rawUi.theme
        : DEFAULT_UI_PREFERENCES.theme,
    sidebarCollapsed:
      typeof rawUi.sidebarCollapsed === "boolean"
        ? rawUi.sidebarCollapsed
        : DEFAULT_UI_PREFERENCES.sidebarCollapsed,
    calendarView:
      rawUi.calendarView === "month" || rawUi.calendarView === "year"
        ? rawUi.calendarView
        : DEFAULT_UI_PREFERENCES.calendarView,
  };

  return {
    version: CURRENT_DATA_VERSION,
    contacts,
    occasions,
    reminderPreferences,
    completedReminders: sanitizeArray<CompletedReminder>(obj.completedReminders),
    snoozedReminders: sanitizeArray<SnoozedReminder>(obj.snoozedReminders),
    notificationHistory: sanitizeArray<NotificationHistoryItem>(
      obj.notificationHistory
    ),
    uiPreferences,
  };
}

export function loadWishlyData(): WishlyData {
  if (typeof window === "undefined") return createDefaultWishlyData();
  try {
    const raw = window.localStorage.getItem(WISHLY_STORAGE_KEY);
    if (!raw) return createDefaultWishlyData();
    const parsed: unknown = JSON.parse(raw);
    return sanitizeWishlyData(parsed);
  } catch {
    return createDefaultWishlyData();
  }
}

export function saveWishlyData(data: WishlyData): {
  ok: boolean;
  error?: string;
} {
  if (typeof window === "undefined") return { ok: true };
  try {
    const payload = JSON.stringify({
      ...data,
      version: CURRENT_DATA_VERSION,
    });
    window.localStorage.setItem(WISHLY_STORAGE_KEY, payload);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save to localStorage";
    return { ok: false, error: message };
  }
}

export function clearWishlyData(): WishlyData {
  const empty = createDefaultWishlyData();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(WISHLY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return empty;
}

export function exportBackupJson(data: WishlyData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wishly-backup-${format(new Date(), "yyyy-MM-dd")}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(jsonText: string): {
  data?: WishlyData;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") {
      return { error: "Invalid backup file format." };
    }
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.contacts) || !Array.isArray(obj.occasions)) {
      return {
        error: "Backup file is missing required contacts or occasions data.",
      };
    }
    return { data: sanitizeWishlyData(parsed) };
  } catch {
    return { error: "Could not parse JSON backup file." };
  }
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportContactsCsv(
  contacts: Contact[],
  occasions: Occasion[]
): void {
  const headers = [
    "Name",
    "Phone",
    "Relationship",
    "Relationship Detail",
    "Notes",
    "Occasions",
  ];

  const rows = contacts.map((c) => {
    const contactOccasions = occasions
      .filter((o) => o.contactId === c.id)
      .map((o) => {
        const mm = String(o.month).padStart(2, "0");
        const dd = String(o.day).padStart(2, "0");
        const dateStr = o.year ? `${o.year}-${mm}-${dd}` : `${mm}-${dd}`;
        return `${o.label} (${dateStr})`;
      })
      .join("; ");

    return [
      c.name,
      c.phone ?? "",
      c.relationship,
      c.relationshipDetail ?? "",
      c.notes ?? "",
      contactOccasions,
    ]
      .map(escapeCsvField)
      .join(",");
  });

  const csv = [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wishly-contacts-${format(new Date(), "yyyy-MM-dd")}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

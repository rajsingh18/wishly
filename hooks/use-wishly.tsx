"use client";

import * as React from "react";
import { addDays, addHours } from "date-fns";
import { wishlyApi } from "@/lib/api";
import { getAllUpcomingOccurrences } from "@/lib/dates";
import {
  evaluateDueNotifications,
  getNotificationPermission,
  requestBrowserNotificationPermission,
  type BrowserNotificationPermission,
} from "@/lib/notifications";
import { computeReminders } from "@/lib/reminders";
import {
  clearWishlyData,
  createDefaultWishlyData,
  exportBackupJson,
  exportContactsCsv,
  parseBackupJson,
  sanitizeWishlyData,
  WISHLY_STORAGE_KEY,
} from "@/lib/storage";
import { generateId } from "@/lib/utils";
import type {
  ComputedReminder,
  Contact,
  NotificationHistoryItem,
  Occasion,
  OccasionOccurrence,
  OccasionType,
  RelationshipType,
  ReminderPreferences,
  UIPreferences,
  WishlyData,
} from "@/types/wishly";

export interface OccasionInput {
  id?: string;
  type: OccasionType;
  label: string;
  month: number;
  day: number;
  year?: number;
  reminderOffsets?: number[];
}

export interface ContactInput {
  name: string;
  phone?: string;
  relationship: RelationshipType;
  relationshipDetail?: string;
  photoDataUrl?: string;
  notes?: string;
  occasions: OccasionInput[];
}

export interface InAppToast {
  id: string;
  title: string;
  body: string;
  type?: "info" | "success" | "warning";
}

interface WishlyContextValue {
  isHydrated: boolean;
  backendError: string | null;
  data: WishlyData;
  upcomingOccurrences: OccasionOccurrence[];
  computedReminders: ComputedReminder[];
  unreadCount: number;
  notificationPermission: BrowserNotificationPermission;
  toasts: InAppToast[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<InAppToast, "id">) => void;

  // Contacts & Occasions CRUD
  addContact: (input: ContactInput) => Contact;
  updateContact: (contactId: string, input: ContactInput) => void;
  deleteContact: (contactId: string) => void;

  // Reminders
  completeReminder: (reminder: ComputedReminder) => void;
  uncompleteReminder: (reminderId: string) => void;
  snoozeReminder: (reminder: ComputedReminder, hours: number) => void;
  updateReminderPreferences: (prefs: Partial<ReminderPreferences>) => void;

  // Notifications
  requestNotifications: () => Promise<BrowserNotificationPermission>;
  runNotificationCheck: () => number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotificationHistory: () => void;

  // UI & Storage
  updateUIPreferences: (prefs: Partial<UIPreferences>) => void;
  exportBackup: () => void;
  importBackup: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
  exportCsv: () => void;
  clearAllData: () => void;
  loadSampleData: () => void;
  refreshFromServer: () => Promise<void>;
}

const WishlyContext = React.createContext<WishlyContextValue | null>(null);

function readLegacyLocalStorage(): WishlyData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WISHLY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeWishlyData(parsed);
  } catch {
    return null;
  }
}

export function WishlyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<WishlyData>(() =>
    createDefaultWishlyData()
  );
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [backendError, setBackendError] = React.useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] =
    React.useState<BrowserNotificationPermission>("default");
  const [toasts, setToasts] = React.useState<InAppToast[]>([]);
  const [nowTick, setNowTick] = React.useState<number>(0);

  const pushToast = React.useCallback((toast: Omit<InAppToast, "id">) => {
    const id = generateId("toast");
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  }, []);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshFromServer = React.useCallback(async () => {
    try {
      const serverData = await wishlyApi.bootstrap();
      const legacy = readLegacyLocalStorage();

      if (
        legacy &&
        (legacy.contacts.length > 0 ||
          legacy.occasions.length > 0 ||
          legacy.notificationHistory.length > 0)
      ) {
        const merged = await wishlyApi.importData(legacy, "merge");
        clearWishlyData();
        setData(merged);
        pushToast({
          title: "Migrated to Supabase",
          body: `Moved ${legacy.contacts.length} contact(s) from localStorage to your Supabase database.`,
          type: "success",
        });
      } else {
        if (legacy) clearWishlyData();
        setData(serverData);
      }
      setBackendError(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not connect to Django backend";
      setBackendError(msg);
      pushToast({
        title: "Backend connection error",
        body: "Could not reach Django API. Check NEXT_PUBLIC_API_URL and ensure Django is running.",
        type: "warning",
      });
    }
  }, [pushToast]);

  // Load from Django + Supabase on mount (and migrate any legacy localStorage data)
  React.useEffect(() => {
    let active = true;
    setNotificationPermission(getNotificationPermission());
    setNowTick(Date.now());

    refreshFromServer().finally(() => {
      if (active) setIsHydrated(true);
    });

    return () => {
      active = false;
    };
  }, [refreshFromServer]);

  // Apply theme to <html>
  React.useEffect(() => {
    if (!isHydrated) return;
    const root = document.documentElement;
    const applyTheme = () => {
      const theme = data.uiPreferences.theme;
      const isDark =
        theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", isDark);
    };
    applyTheme();

    if (data.uiPreferences.theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", applyTheme);
      return () => mq.removeEventListener("change", applyTheme);
    }
  }, [data.uiPreferences.theme, isHydrated]);

  const now = React.useMemo(
    () => (nowTick > 0 ? new Date(nowTick) : new Date(2026, 0, 1)),
    [nowTick]
  );

  const upcomingOccurrences = React.useMemo(
    () => getAllUpcomingOccurrences(data.occasions, data.contacts, now),
    [data.occasions, data.contacts, now]
  );

  const computedReminders = React.useMemo(
    () =>
      computeReminders(
        data.occasions,
        data.contacts,
        data.reminderPreferences,
        data.completedReminders,
        data.snoozedReminders,
        now
      ),
    [
      data.occasions,
      data.contacts,
      data.reminderPreferences,
      data.completedReminders,
      data.snoozedReminders,
      now,
    ]
  );

  const unreadCount = React.useMemo(
    () => data.notificationHistory.filter((n) => !n.read).length,
    [data.notificationHistory]
  );

  const runNotificationCheck = React.useCallback((): number => {
    const currentNow = new Date();
    const reminders = computeReminders(
      data.occasions,
      data.contacts,
      data.reminderPreferences,
      data.completedReminders,
      data.snoozedReminders,
      currentNow
    );
    const due = reminders.filter((r) => r.isDueNow);
    const newItems = evaluateDueNotifications(
      due,
      data.notificationHistory,
      data.reminderPreferences
    );

    if (newItems.length > 0) {
      setData((prev) => ({
        ...prev,
        notificationHistory: [...newItems, ...prev.notificationHistory].slice(
          0,
          200
        ),
      }));

      wishlyApi.batchNotifications(newItems).catch(() => {
        // ignore background sync error
      });

      if (data.reminderPreferences.inAppAlertsEnabled) {
        newItems.slice(0, 2).forEach((item) => {
          pushToast({
            title: item.title,
            body: item.body,
            type: "info",
          });
        });
      }
    }

    return newItems.length;
  }, [data, pushToast]);

  const initialCheckDone = React.useRef(false);
  React.useEffect(() => {
    if (!isHydrated || backendError) return;
    if (!initialCheckDone.current) {
      initialCheckDone.current = true;
      runNotificationCheck();
    }
    const intervalMs = Math.max(
      60_000,
      data.reminderPreferences.checkIntervalMinutes * 60_000
    );
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
      runNotificationCheck();
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    isHydrated,
    backendError,
    data.reminderPreferences.checkIntervalMinutes,
    runNotificationCheck,
  ]);

  const addContact = React.useCallback(
    (input: ContactInput): Contact => {
      const timestamp = new Date().toISOString();
      const contactId = generateId("contact");
      const newContact: Contact = {
        id: contactId,
        name: input.name.trim(),
        phone: input.phone?.trim() || undefined,
        relationship: input.relationship,
        relationshipDetail: input.relationshipDetail?.trim() || undefined,
        photoDataUrl: input.photoDataUrl,
        notes: input.notes?.trim() || undefined,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      const newOccasions: Occasion[] = input.occasions.map((o) => ({
        id: o.id || generateId("occ"),
        contactId,
        type: o.type,
        label: o.label.trim(),
        month: o.month,
        day: o.day,
        year: o.year,
        reminderOffsets:
          o.reminderOffsets && o.reminderOffsets.length > 0
            ? o.reminderOffsets
            : undefined,
        createdAt: timestamp,
        updatedAt: timestamp,
      }));

      setData((prev) => ({
        ...prev,
        contacts: [newContact, ...prev.contacts],
        occasions: [...newOccasions, ...prev.occasions],
      }));

      wishlyApi
        .createContact({
          ...input,
          id: contactId,
          occasions: newOccasions.map((o) => ({
            id: o.id,
            type: o.type,
            label: o.label,
            month: o.month,
            day: o.day,
            year: o.year,
            reminderOffsets: o.reminderOffsets,
          })),
        } as ContactInput & { id: string })
        .catch(() => {
          pushToast({
            title: "Save failed",
            body: "Could not save contact to Supabase. Please check backend connection.",
            type: "warning",
          });
        });

      pushToast({
        title: "Contact added",
        body: `${newContact.name} saved to Supabase with ${newOccasions.length} occasion${
          newOccasions.length === 1 ? "" : "s"
        }.`,
        type: "success",
      });

      return newContact;
    },
    [pushToast]
  );

  const updateContact = React.useCallback(
    (contactId: string, input: ContactInput) => {
      const timestamp = new Date().toISOString();
      let preparedOccasions: Occasion[] = [];

      setData((prev) => {
        const updatedContacts = prev.contacts.map((c) =>
          c.id === contactId
            ? {
                ...c,
                name: input.name.trim(),
                phone: input.phone?.trim() || undefined,
                relationship: input.relationship,
                relationshipDetail:
                  input.relationshipDetail?.trim() || undefined,
                photoDataUrl: input.photoDataUrl,
                notes: input.notes?.trim() || undefined,
                updatedAt: timestamp,
              }
            : c
        );

        const remainingOccasions = prev.occasions.filter(
          (o) => o.contactId !== contactId
        );
        const existingMap = new Map(
          prev.occasions
            .filter((o) => o.contactId === contactId)
            .map((o) => [o.id, o])
        );

        preparedOccasions = input.occasions.map((o) => {
          const existing = o.id ? existingMap.get(o.id) : undefined;
          return {
            id: existing?.id || o.id || generateId("occ"),
            contactId,
            type: o.type,
            label: o.label.trim(),
            month: o.month,
            day: o.day,
            year: o.year,
            reminderOffsets:
              o.reminderOffsets && o.reminderOffsets.length > 0
                ? o.reminderOffsets
                : undefined,
            createdAt: existing?.createdAt || timestamp,
            updatedAt: timestamp,
          };
        });

        return {
          ...prev,
          contacts: updatedContacts,
          occasions: [...preparedOccasions, ...remainingOccasions],
        };
      });

      wishlyApi
        .updateContact(contactId, {
          ...input,
          occasions: preparedOccasions.map((o) => ({
            id: o.id,
            type: o.type,
            label: o.label,
            month: o.month,
            day: o.day,
            year: o.year,
            reminderOffsets: o.reminderOffsets,
          })),
        })
        .catch(() => {
          pushToast({
            title: "Update failed",
            body: "Could not sync contact update to Supabase.",
            type: "warning",
          });
        });

      pushToast({
        title: "Contact updated",
        body: `${input.name.trim()} has been updated.`,
        type: "success",
      });
    },
    [pushToast]
  );

  const deleteContact = React.useCallback(
    (contactId: string) => {
      setData((prev) => {
        const removedOccasionIds = new Set(
          prev.occasions
            .filter((o) => o.contactId === contactId)
            .map((o) => o.id)
        );
        return {
          ...prev,
          contacts: prev.contacts.filter((c) => c.id !== contactId),
          occasions: prev.occasions.filter((o) => o.contactId !== contactId),
          completedReminders: prev.completedReminders.filter(
            (r) => !removedOccasionIds.has(r.occasionId)
          ),
          notificationHistory: prev.notificationHistory.filter(
            (n) => n.contactId !== contactId
          ),
        };
      });

      wishlyApi.deleteContact(contactId).catch(() => {
        pushToast({
          title: "Delete failed",
          body: "Could not delete contact from Supabase.",
          type: "warning",
        });
      });

      pushToast({
        title: "Contact deleted",
        body: "Contact and its occasions were removed from Supabase.",
        type: "info",
      });
    },
    [pushToast]
  );

  const completeReminder = React.useCallback(
    (reminder: ComputedReminder) => {
      const payload = {
        id: reminder.id,
        occasionId: reminder.occasion.id,
        contactId: reminder.contact.id,
        occurrenceDate: reminder.occurrenceDateStr,
        offsetDays: reminder.offsetDays,
      };

      setData((prev) => {
        if (prev.completedReminders.some((r) => r.id === reminder.id)) {
          return prev;
        }
        return {
          ...prev,
          completedReminders: [
            {
              ...payload,
              completedAt: new Date().toISOString(),
            },
            ...prev.completedReminders,
          ],
          snoozedReminders: prev.snoozedReminders.filter(
            (s) => s.id !== reminder.id
          ),
        };
      });

      wishlyApi.completeReminder(payload).catch(() => {});

      pushToast({
        title: "Reminder completed",
        body: `Marked ${reminder.contact.name}'s ${reminder.occasion.label} reminder as done.`,
        type: "success",
      });
    },
    [pushToast]
  );

  const uncompleteReminder = React.useCallback((reminderId: string) => {
    setData((prev) => ({
      ...prev,
      completedReminders: prev.completedReminders.filter(
        (r) => r.id !== reminderId
      ),
    }));
    wishlyApi.uncompleteReminder(reminderId).catch(() => {});
  }, []);

  const snoozeReminder = React.useCallback(
    (reminder: ComputedReminder, hours: number) => {
      const snoozedUntil = addHours(new Date(), hours).toISOString();
      setData((prev) => ({
        ...prev,
        snoozedReminders: [
          ...prev.snoozedReminders.filter((s) => s.id !== reminder.id),
          { id: reminder.id, snoozedUntil },
        ],
      }));
      wishlyApi.snoozeReminder({ id: reminder.id, snoozedUntil }).catch(() => {});
      pushToast({
        title: "Reminder snoozed",
        body: `Snoozed for ${
          hours >= 24 ? `${hours / 24} day(s)` : `${hours} hour(s)`
        }.`,
        type: "info",
      });
    },
    [pushToast]
  );

  const updateReminderPreferences = React.useCallback(
    (prefs: Partial<ReminderPreferences>) => {
      setData((prev) => ({
        ...prev,
        reminderPreferences: { ...prev.reminderPreferences, ...prefs },
      }));
      wishlyApi.updateReminderPreferences(prefs).catch(() => {});
    },
    []
  );

  const requestNotifications =
    React.useCallback(async (): Promise<BrowserNotificationPermission> => {
      const perm = await requestBrowserNotificationPermission();
      setNotificationPermission(perm);
      if (perm === "granted") {
        setData((prev) => ({
          ...prev,
          reminderPreferences: {
            ...prev.reminderPreferences,
            browserNotificationsEnabled: true,
          },
        }));
        wishlyApi
          .updateReminderPreferences({ browserNotificationsEnabled: true })
          .catch(() => {});
        pushToast({
          title: "Notifications enabled",
          body: "Browser notifications are now active while Wishly is open.",
          type: "success",
        });
      }
      return perm;
    }, [pushToast]);

  const markNotificationRead = React.useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notificationHistory: prev.notificationHistory.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
    wishlyApi.markNotificationRead(id).catch(() => {});
  }, []);

  const markAllNotificationsRead = React.useCallback(() => {
    setData((prev) => ({
      ...prev,
      notificationHistory: prev.notificationHistory.map((n) => ({
        ...n,
        read: true,
      })),
    }));
    wishlyApi.markAllNotificationsRead().catch(() => {});
  }, []);

  const clearNotificationHistory = React.useCallback(() => {
    setData((prev) => ({
      ...prev,
      notificationHistory: [],
    }));
    wishlyApi.clearNotifications().catch(() => {});
  }, []);

  const updateUIPreferences = React.useCallback(
    (prefs: Partial<UIPreferences>) => {
      setData((prev) => ({
        ...prev,
        uiPreferences: { ...prev.uiPreferences, ...prefs },
      }));
      wishlyApi.updateUIPreferences(prefs).catch(() => {});
    },
    []
  );

  const exportBackup = React.useCallback(() => {
    exportBackupJson(data);
    pushToast({
      title: "Backup exported",
      body: "Your Wishly JSON backup has been downloaded.",
      type: "success",
    });
  }, [data, pushToast]);

  const importBackup = React.useCallback(
    async (jsonText: string) => {
      const result = parseBackupJson(jsonText);
      if (result.error || !result.data) {
        return { ok: false, error: result.error || "Invalid backup" };
      }
      try {
        const imported = await wishlyApi.importData(result.data, "replace");
        setData(imported);
        pushToast({
          title: "Backup restored to Supabase",
          body: `Imported ${imported.contacts.length} contacts and ${imported.occasions.length} occasions.`,
          type: "success",
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to import to backend",
        };
      }
    },
    [pushToast]
  );

  const exportCsv = React.useCallback(() => {
    exportContactsCsv(data.contacts, data.occasions);
    pushToast({
      title: "Contacts exported",
      body: "Your contacts CSV file has been downloaded.",
      type: "success",
    });
  }, [data.contacts, data.occasions, pushToast]);

  const clearAllData = React.useCallback(() => {
    clearWishlyData();
    setData(createDefaultWishlyData());
    wishlyApi
      .clearAll()
      .then((fresh) => setData(fresh))
      .catch(() => {});
    pushToast({
      title: "All data cleared",
      body: "Supabase database has been reset to a clean slate.",
      type: "info",
    });
  }, [pushToast]);

  const loadSampleData = React.useCallback(() => {
    const today = new Date();
    const dToday = today;
    const dIn3 = addDays(today, 3);
    const dIn6 = addDays(today, 6);
    const dIn18 = addDays(today, 18);
    const dFeb29 = new Date(1996, 1, 29);
    const ts = today.toISOString();

    const c1: Contact = {
      id: generateId("contact"),
      name: "Maya Lin",
      phone: "+1 (555) 234-8910",
      relationship: "partner",
      relationshipDetail: "Fiancée",
      notes: "Loves matcha tiramisu and handwritten letters.",
      createdAt: ts,
      updatedAt: ts,
    };
    const c2: Contact = {
      id: generateId("contact"),
      name: "Aarav Sharma",
      phone: "+1 (555) 812-3349",
      relationship: "family",
      relationshipDetail: "Brother",
      notes: "Into mechanical keyboards & specialty coffee.",
      createdAt: ts,
      updatedAt: ts,
    };
    const c3: Contact = {
      id: generateId("contact"),
      name: "Elena & Marcus",
      phone: "+1 (555) 449-1203",
      relationship: "friend",
      relationshipDetail: "College Friends",
      notes: "Send a bottle of sparkling rosé for their anniversary.",
      createdAt: ts,
      updatedAt: ts,
    };
    const c4: Contact = {
      id: generateId("contact"),
      name: "Liam O'Connor",
      relationship: "colleague",
      relationshipDetail: "Design Lead",
      notes: "Born on a leap day!",
      createdAt: ts,
      updatedAt: ts,
    };

    const sampleOccasions: Occasion[] = [
      {
        id: generateId("occ"),
        contactId: c1.id,
        type: "birthday",
        label: "Birthday",
        month: dIn3.getMonth() + 1,
        day: dIn3.getDate(),
        year: 1997,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: generateId("occ"),
        contactId: c1.id,
        type: "relationship_anniversary",
        label: "Relationship Anniversary",
        month: dIn18.getMonth() + 1,
        day: dIn18.getDate(),
        year: 2021,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: generateId("occ"),
        contactId: c2.id,
        type: "birthday",
        label: "Birthday",
        month: dToday.getMonth() + 1,
        day: dToday.getDate(),
        year: 1994,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: generateId("occ"),
        contactId: c3.id,
        type: "wedding_anniversary",
        label: "Wedding Anniversary",
        month: dIn6.getMonth() + 1,
        day: dIn6.getDate(),
        year: 2019,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: generateId("occ"),
        contactId: c4.id,
        type: "birthday",
        label: "Birthday",
        month: dFeb29.getMonth() + 1,
        day: dFeb29.getDate(),
        year: 1996,
        createdAt: ts,
        updatedAt: ts,
      },
    ];

    const samplePayload: WishlyData = {
      ...data,
      contacts: [c1, c2, c3, c4],
      occasions: sampleOccasions,
    };

    setData(samplePayload);
    wishlyApi
      .importData(samplePayload, "merge")
      .then((saved) => setData(saved))
      .catch(() => {});

    pushToast({
      title: "Sample celebrations loaded",
      body: "Saved 4 sample contacts and 5 occasions to Supabase.",
      type: "success",
    });
  }, [data, pushToast]);

  const value: WishlyContextValue = {
    isHydrated,
    backendError,
    data,
    upcomingOccurrences,
    computedReminders,
    unreadCount,
    notificationPermission,
    toasts,
    dismissToast,
    pushToast,
    addContact,
    updateContact,
    deleteContact,
    completeReminder,
    uncompleteReminder,
    snoozeReminder,
    updateReminderPreferences,
    requestNotifications,
    runNotificationCheck,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotificationHistory,
    updateUIPreferences,
    exportBackup,
    importBackup,
    exportCsv,
    clearAllData,
    loadSampleData,
    refreshFromServer,
  };

  return (
    <WishlyContext.Provider value={value}>{children}</WishlyContext.Provider>
  );
}

export function useWishly() {
  const ctx = React.useContext(WishlyContext);
  if (!ctx) {
    throw new Error("useWishly must be used inside a WishlyProvider");
  }
  return ctx;
}

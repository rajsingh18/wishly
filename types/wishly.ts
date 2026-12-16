export type OccasionType =
  | "birthday"
  | "wedding_anniversary"
  | "relationship_anniversary"
  | "custom";

export type RelationshipType =
  | "family"
  | "friend"
  | "partner"
  | "colleague"
  | "other";

export interface Occasion {
  id: string;
  contactId: string;
  type: OccasionType;
  label: string;
  month: number; // 1 - 12
  day: number; // 1 - 31
  year?: number; // Optional birth year or start year
  reminderOffsets?: number[]; // Optional per-occasion override (days before)
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  phone?: string;
  relationship: RelationshipType;
  relationshipDetail?: string;
  photoDataUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderPreferences {
  defaultOffsets: number[]; // e.g., [30, 7, 3, 1, 0]
  customOffsets: number[]; // Additional custom day offsets
  browserNotificationsEnabled: boolean;
  inAppAlertsEnabled: boolean;
  checkIntervalMinutes: number;
}

export interface CompletedReminder {
  id: string; // `${occasionId}:${occurrenceDate}:${offsetDays}`
  occasionId: string;
  contactId: string;
  occurrenceDate: string; // YYYY-MM-DD
  offsetDays: number;
  completedAt: string;
}

export interface SnoozedReminder {
  id: string; // `${occasionId}:${occurrenceDate}:${offsetDays}`
  snoozedUntil: string; // ISO timestamp
}

export interface NotificationHistoryItem {
  id: string;
  reminderKey: string;
  occasionId: string;
  contactId: string;
  title: string;
  body: string;
  triggeredAt: string;
  read: boolean;
  channel: "browser" | "in-app" | "both";
}

export interface UIPreferences {
  theme: "light" | "dark" | "system";
  sidebarCollapsed: boolean;
  calendarView: "month" | "year";
}

export interface WishlyData {
  version: number;
  contacts: Contact[];
  occasions: Occasion[];
  reminderPreferences: ReminderPreferences;
  completedReminders: CompletedReminder[];
  snoozedReminders: SnoozedReminder[];
  notificationHistory: NotificationHistoryItem[];
  uiPreferences: UIPreferences;
}

export interface OccasionOccurrence {
  occasion: Occasion;
  contact: Contact;
  nextDate: Date;
  occurrenceDateStr: string; // YYYY-MM-DD
  daysRemaining: number;
  isToday: boolean;
  isThisMonth: boolean;
  isNext7Days: boolean;
  turningAgeOrYear?: number;
  isFeb29Adjusted: boolean;
}

export interface ComputedReminder {
  id: string; // `${occasionId}:${occurrenceDateStr}:${offsetDays}`
  occasion: Occasion;
  contact: Contact;
  occurrenceDateStr: string;
  nextDate: Date;
  offsetDays: number;
  triggerDate: Date;
  triggerDateStr: string;
  daysUntilTrigger: number;
  daysUntilOccasion: number;
  isDueNow: boolean;
  isUpcoming: boolean;
  isCompleted: boolean;
  isSnoozed: boolean;
  snoozedUntil?: string;
  completedAt?: string;
  turningAgeOrYear?: number;
}

import { differenceInCalendarDays, format, startOfDay, subDays } from "date-fns";
import { getNextOccurrence } from "@/lib/dates";
import type {
  CompletedReminder,
  ComputedReminder,
  Contact,
  Occasion,
  ReminderPreferences,
  SnoozedReminder,
} from "@/types/wishly";

export const STANDARD_REMINDER_OFFSETS = [30, 7, 3, 1, 0] as const;

export function formatOffsetLabel(offsetDays: number): string {
  if (offsetDays === 0) return "On the day";
  if (offsetDays === 1) return "1 day before";
  return `${offsetDays} days before`;
}

export function getEffectiveOffsets(
  occasion: Occasion,
  prefs: ReminderPreferences
): number[] {
  if (occasion.reminderOffsets && occasion.reminderOffsets.length > 0) {
    return Array.from(new Set(occasion.reminderOffsets)).sort((a, b) => b - a);
  }
  return Array.from(
    new Set([...prefs.defaultOffsets, ...prefs.customOffsets])
  ).sort((a, b) => b - a);
}

export function computeReminders(
  occasions: Occasion[],
  contacts: Contact[],
  prefs: ReminderPreferences,
  completedReminders: CompletedReminder[],
  snoozedReminders: SnoozedReminder[],
  now: Date = new Date()
): ComputedReminder[] {
  const today = startOfDay(now);
  const contactMap = new Map(contacts.map((c) => [c.id, c]));
  const completedMap = new Map(completedReminders.map((r) => [r.id, r]));
  const snoozedMap = new Map(snoozedReminders.map((r) => [r.id, r]));

  const results: ComputedReminder[] = [];

  for (const occasion of occasions) {
    const contact = contactMap.get(occasion.contactId);
    if (!contact) continue;

    const occurrence = getNextOccurrence(occasion, contact, now);
    const offsets = getEffectiveOffsets(occasion, prefs);

    for (const offsetDays of offsets) {
      const triggerDate = startOfDay(subDays(occurrence.nextDate, offsetDays));
      const triggerDateStr = format(triggerDate, "yyyy-MM-dd");
      const daysUntilTrigger = differenceInCalendarDays(triggerDate, today);

      const id = `${occasion.id}:${occurrence.occurrenceDateStr}:${offsetDays}`;
      const completed = completedMap.get(id);
      const snoozed = snoozedMap.get(id);

      const isCompleted = Boolean(completed);
      const isSnoozed =
        !isCompleted &&
        Boolean(snoozed && new Date(snoozed.snoozedUntil).getTime() > now.getTime());

      // A reminder is due if its trigger date is today or earlier (within this occurrence cycle)
      // and it hasn't been completed or snoozed.
      const isDueNow =
        !isCompleted &&
        !isSnoozed &&
        daysUntilTrigger <= 0 &&
        occurrence.daysRemaining >= 0;

      const isUpcoming = !isCompleted && !isDueNow;

      results.push({
        id,
        occasion,
        contact,
        occurrenceDateStr: occurrence.occurrenceDateStr,
        nextDate: occurrence.nextDate,
        offsetDays,
        triggerDate,
        triggerDateStr,
        daysUntilTrigger,
        daysUntilOccasion: occurrence.daysRemaining,
        isDueNow,
        isUpcoming,
        isCompleted,
        isSnoozed,
        snoozedUntil: isSnoozed ? snoozed?.snoozedUntil : undefined,
        completedAt: completed?.completedAt,
        turningAgeOrYear: occurrence.turningAgeOrYear,
      });
    }
  }

  return results.sort((a, b) => {
    if (a.daysUntilTrigger !== b.daysUntilTrigger) {
      return a.daysUntilTrigger - b.daysUntilTrigger;
    }
    return a.offsetDays - b.offsetDays;
  });
}

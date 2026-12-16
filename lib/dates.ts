import {
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isLeapYear,
  startOfDay,
} from "date-fns";
import type {
  Contact,
  Occasion,
  OccasionOccurrence,
  OccasionType,
} from "@/types/wishly";

export function resolveOccasionDateForYear(
  month: number,
  day: number,
  targetYear: number
): { date: Date; isFeb29Adjusted: boolean } {
  const safeMonth = Math.min(Math.max(1, month), 12);
  let safeDay = day;
  let isFeb29Adjusted = false;

  if (safeMonth === 2 && day === 29 && !isLeapYear(new Date(targetYear, 0, 1))) {
    safeDay = 28;
    isFeb29Adjusted = true;
  } else {
    const maxDays = getDaysInMonth(new Date(targetYear, safeMonth - 1, 1));
    safeDay = Math.min(Math.max(1, day), maxDays);
  }

  return {
    date: startOfDay(new Date(targetYear, safeMonth - 1, safeDay)),
    isFeb29Adjusted,
  };
}

export function getNextOccurrence(
  occasion: Occasion,
  contact: Contact,
  referenceDate: Date = new Date()
): OccasionOccurrence {
  const today = startOfDay(referenceDate);
  const currentYear = today.getFullYear();

  let resolved = resolveOccasionDateForYear(
    occasion.month,
    occasion.day,
    currentYear
  );

  if (differenceInCalendarDays(resolved.date, today) < 0) {
    resolved = resolveOccasionDateForYear(
      occasion.month,
      occasion.day,
      currentYear + 1
    );
  }

  const daysRemaining = differenceInCalendarDays(resolved.date, today);
  const occurrenceDateStr = format(resolved.date, "yyyy-MM-dd");
  const isToday = daysRemaining === 0;
  const isNext7Days = daysRemaining >= 0 && daysRemaining <= 7;
  const isThisMonth =
    resolved.date.getMonth() === today.getMonth() &&
    resolved.date.getFullYear() === today.getFullYear();

  const turningAgeOrYear =
    typeof occasion.year === "number" && occasion.year > 0
      ? resolved.date.getFullYear() - occasion.year
      : undefined;

  return {
    occasion,
    contact,
    nextDate: resolved.date,
    occurrenceDateStr,
    daysRemaining,
    isToday,
    isThisMonth,
    isNext7Days,
    turningAgeOrYear:
      turningAgeOrYear !== undefined && turningAgeOrYear >= 0
        ? turningAgeOrYear
        : undefined,
    isFeb29Adjusted: resolved.isFeb29Adjusted,
  };
}

export function getAllUpcomingOccurrences(
  occasions: Occasion[],
  contacts: Contact[],
  referenceDate: Date = new Date()
): OccasionOccurrence[] {
  const contactMap = new Map(contacts.map((c) => [c.id, c]));
  const list: OccasionOccurrence[] = [];

  for (const occasion of occasions) {
    const contact = contactMap.get(occasion.contactId);
    if (!contact) continue;
    list.push(getNextOccurrence(occasion, contact, referenceDate));
  }

  return list.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function getOccurrencesOnDate(
  occasions: Occasion[],
  contacts: Contact[],
  targetDate: Date
): OccasionOccurrence[] {
  const contactMap = new Map(contacts.map((c) => [c.id, c]));
  const targetDay = startOfDay(targetDate);
  const targetYear = targetDay.getFullYear();
  const targetStr = format(targetDay, "yyyy-MM-dd");
  const matches: OccasionOccurrence[] = [];

  for (const occasion of occasions) {
    const contact = contactMap.get(occasion.contactId);
    if (!contact) continue;
    const resolved = resolveOccasionDateForYear(
      occasion.month,
      occasion.day,
      targetYear
    );
    if (format(resolved.date, "yyyy-MM-dd") === targetStr) {
      const today = startOfDay(new Date());
      const daysRemaining = differenceInCalendarDays(resolved.date, today);
      const turningAgeOrYear =
        typeof occasion.year === "number" && occasion.year > 0
          ? targetYear - occasion.year
          : undefined;
      matches.push({
        occasion,
        contact,
        nextDate: resolved.date,
        occurrenceDateStr: targetStr,
        daysRemaining,
        isToday: daysRemaining === 0,
        isThisMonth:
          resolved.date.getMonth() === today.getMonth() &&
          resolved.date.getFullYear() === today.getFullYear(),
        isNext7Days: daysRemaining >= 0 && daysRemaining <= 7,
        turningAgeOrYear:
          turningAgeOrYear !== undefined && turningAgeOrYear >= 0
            ? turningAgeOrYear
            : undefined,
        isFeb29Adjusted: resolved.isFeb29Adjusted,
      });
    }
  }

  return matches;
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatDaysRemaining(days: number): string {
  if (days === 0) return "Today!";
  if (days === 1) return "Tomorrow";
  if (days < 0) return `${Math.abs(days)}d ago`;
  if (days < 30) return `In ${days} days`;
  const months = Math.floor(days / 30);
  const rem = days % 30;
  if (rem === 0) return `In ${months}mo`;
  return `In ${months}mo ${rem}d`;
}

export function formatOccasionDate(
  month: number,
  day: number,
  year?: number
): string {
  const refYear = year && year > 0 ? year : 2024; // 2024 is leap year so Feb 29 formats cleanly
  const { date } = resolveOccasionDateForYear(month, day, refYear);
  return year && year > 0
    ? format(date, "MMM d, yyyy")
    : format(date, "MMMM d");
}

export const OCCASION_TYPE_META: Record<
  OccasionType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
    borderClass: string;
    gradientClass: string;
  }
> = {
  birthday: {
    label: "Birthday",
    shortLabel: "Birthday",
    badgeClass:
      "bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800/60",
    dotClass: "bg-fuchsia-500",
    borderClass: "border-l-fuchsia-500",
    gradientClass: "from-fuchsia-500 to-pink-500",
  },
  wedding_anniversary: {
    label: "Wedding Anniversary",
    shortLabel: "Wedding",
    badgeClass:
      "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60",
    dotClass: "bg-violet-500",
    borderClass: "border-l-violet-500",
    gradientClass: "from-violet-600 to-purple-500",
  },
  relationship_anniversary: {
    label: "Relationship Anniversary",
    shortLabel: "Anniversary",
    badgeClass:
      "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60",
    dotClass: "bg-rose-500",
    borderClass: "border-l-rose-500",
    gradientClass: "from-rose-500 to-pink-400",
  },
  custom: {
    label: "Special Occasion",
    shortLabel: "Custom",
    badgeClass:
      "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
    dotClass: "bg-indigo-500",
    borderClass: "border-l-indigo-500",
    gradientClass: "from-indigo-500 to-violet-500",
  },
};

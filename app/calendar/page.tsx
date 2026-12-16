"use client";

import * as React from "react";
import {
  addMonths,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subYears,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
  Plus,
} from "lucide-react";
import { ContactFormDialog } from "@/components/contacts/contact-form-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useWishly } from "@/hooks/use-wishly";
import {
  formatOrdinal,
  getOccurrencesOnDate,
  OCCASION_TYPE_META,
} from "@/lib/dates";
import { cn, formatShortContactName } from "@/lib/utils";
import type { OccasionType } from "@/types/wishly";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEGEND_TYPES: OccasionType[] = [
  "birthday",
  "wedding_anniversary",
  "relationship_anniversary",
  "custom",
];

export default function CalendarPage() {
  const { isHydrated, data, updateUIPreferences } = useWishly();
  const [cursorDate, setCursorDate] = React.useState<Date>(
    () => new Date(2026, 0, 1)
  );
  const [selectedDate, setSelectedDate] = React.useState<Date>(
    () => new Date(2026, 0, 1)
  );
  const [addOpen, setAddOpen] = React.useState(false);

  React.useEffect(() => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDate(now);
  }, []);

  const view = data.uiPreferences.calendarView;

  const monthDays = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorDate));
    const end = endOfWeek(endOfMonth(cursorDate));
    return eachDayOfInterval({ start, end });
  }, [cursorDate]);

  const selectedOccurrences = React.useMemo(
    () => getOccurrencesOnDate(data.occasions, data.contacts, selectedDate),
    [data.occasions, data.contacts, selectedDate]
  );

  const handlePrev = () => {
    setCursorDate((d) => (view === "month" ? subMonths(d, 1) : subYears(d, 1)));
  };

  const handleNext = () => {
    setCursorDate((d) => (view === "month" ? addMonths(d, 1) : addYears(d, 1)));
  };

  const handleToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDate(now);
  };

  if (!isHydrated) {
    return <div className="h-96 rounded-3xl bg-muted/60 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Calendar
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Explore birthdays and anniversaries across months or the entire
            year.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => updateUIPreferences({ calendarView: "month" })}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                view === "month"
                  ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => updateUIPreferences({ calendarView: "year" })}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                view === "year"
                  ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Yearly
            </button>
          </div>

          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Navigation & Legend */}
      <Card>
        <CardContent className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrev}
                aria-label={view === "month" ? "Previous month" : "Previous year"}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="min-w-36 sm:min-w-44 text-center text-base sm:text-lg font-bold">
                {view === "month"
                  ? format(cursorDate, "MMMM yyyy")
                  : format(cursorDate, "yyyy")}
              </h2>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNext}
                aria-label={view === "month" ? "Next month" : "Next year"}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="secondary" size="sm" onClick={handleToday}>
              Today
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {LEGEND_TYPES.map((type) => {
              const meta = OCCASION_TYPE_META[type];
              return (
                <span key={type} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                  <span className="text-muted-foreground font-medium">
                    {meta.shortLabel}
                  </span>
                </span>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {view === "month" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Grid */}
          <Card className="lg:col-span-2">
            <CardContent className="p-4 sm:p-5">
              <div className="grid grid-cols-7 gap-1 mb-2">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-1.5 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((day) => {
                  const inMonth = isSameMonth(day, cursorDate);
                  const today = isToday(day);
                  const selected = isSameDay(day, selectedDate);
                  const items = getOccurrencesOnDate(
                    data.occasions,
                    data.contacts,
                    day
                  );

                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        "relative flex flex-col items-start justify-between min-h-[72px] sm:min-h-[86px] rounded-2xl border p-2 text-left transition-all cursor-pointer",
                        inMonth
                          ? "bg-card border-border/70 hover:border-purple-300 dark:hover:border-purple-700"
                          : "bg-muted/25 border-transparent opacity-45",
                        selected &&
                          "ring-2 ring-purple-500 border-purple-400 bg-purple-50/40 dark:bg-purple-950/30",
                        today &&
                          "border-pink-400 dark:border-pink-500 bg-pink-50/40 dark:bg-pink-950/20"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                          today
                            ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white"
                            : "text-foreground"
                        )}
                      >
                        {format(day, "d")}
                      </span>

                      {items.length > 0 && (
                        <div className="w-full space-y-1 mt-1">
                          <div className="flex flex-wrap gap-1 sm:hidden">
                            {items.slice(0, 3).map((item) => (
                              <span
                                key={item.occasion.id}
                                className={`h-2 w-2 rounded-full ${
                                  OCCASION_TYPE_META[item.occasion.type].dotClass
                                }`}
                              />
                            ))}
                          </div>
                          <div className="hidden sm:flex flex-col gap-0.5">
                            {items.slice(0, 2).map((item) => {
                              const meta =
                                OCCASION_TYPE_META[item.occasion.type];
                              return (
                                <span
                                  key={item.occasion.id}
                                  className={`truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold border ${meta.badgeClass}`}
                                  title={item.contact.name}
                                >
                                  {formatShortContactName(item.contact.name)}
                                </span>
                              );
                            })}
                            {items.length > 2 && (
                              <span className="text-[10px] font-semibold text-muted-foreground pl-1">
                                +{items.length - 2} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selected Date Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarDays className="h-5 w-5 text-purple-500" />
                {format(selectedDate, "EEEE, MMM d, yyyy")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedOccurrences.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <PartyPopper className="mx-auto h-7 w-7 text-muted-foreground/60 mb-2" />
                  <p className="text-sm font-medium text-foreground">
                    No celebrations on this date
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select another highlighted day or add a new contact.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedOccurrences.map((item) => {
                    const meta = OCCASION_TYPE_META[item.occasion.type];
                    return (
                      <div
                        key={item.occasion.id}
                        className="rounded-2xl border border-border/80 bg-muted/30 p-3.5 space-y-2"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={item.contact.name}
                            src={item.contact.photoDataUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">
                              {item.contact.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {item.occasion.label}
                              </span>
                              {item.turningAgeOrYear !== undefined && (
                                <Badge variant="outline">
                                  {item.occasion.type === "birthday"
                                    ? `Turning ${item.turningAgeOrYear}`
                                    : `${formatOrdinal(
                                        item.turningAgeOrYear
                                      )} Year`}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        {item.contact.notes && (
                          <p className="text-xs text-muted-foreground bg-background/70 rounded-xl p-2.5">
                            {item.contact.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Yearly View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, monthIdx) => {
            const monthDate = new Date(cursorDate.getFullYear(), monthIdx, 1);
            const start = startOfWeek(startOfMonth(monthDate));
            const end = endOfWeek(endOfMonth(monthDate));
            const days = eachDayOfInterval({ start, end });

            return (
              <Card key={monthIdx} className="overflow-hidden">
                <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-bold">
                    {format(monthDate, "MMMM")}
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => {
                      setCursorDate(monthDate);
                      updateUIPreferences({ calendarView: "month" });
                    }}
                    className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                  >
                    Open
                  </button>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
                    {["S", "M", "T", "W", "T", "F", "S"].map((w, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-semibold text-muted-foreground"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5">
                    {days.map((day) => {
                      const inMonth = isSameMonth(day, monthDate);
                      const today = isToday(day);
                      const items = inMonth
                        ? getOccurrencesOnDate(
                            data.occasions,
                            data.contacts,
                            day
                          )
                        : [];
                      const firstType = items[0]?.occasion.type;

                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          onClick={() => {
                            setCursorDate(monthDate);
                            setSelectedDate(day);
                            updateUIPreferences({ calendarView: "month" });
                          }}
                          className={cn(
                            "relative flex h-7 w-full items-center justify-center rounded-lg text-[11px] font-medium transition-colors cursor-pointer",
                            !inMonth && "opacity-0 pointer-events-none",
                            today &&
                              "bg-gradient-to-r from-violet-600 to-pink-500 text-white font-bold",
                            !today &&
                              items.length > 0 &&
                              "bg-purple-100 text-purple-900 dark:bg-purple-900/50 dark:text-purple-100 font-bold",
                            !today &&
                              items.length === 0 &&
                              "hover:bg-muted text-foreground"
                          )}
                          title={
                            items.length > 0
                              ? items
                                  .map(
                                    (i) =>
                                      `${i.contact.name} (${i.occasion.label})`
                                  )
                                  .join(", ")
                              : undefined
                          }
                        >
                          {format(day, "d")}
                          {firstType && !today && (
                            <span
                              className={`absolute bottom-0.5 h-1 w-1 rounded-full ${OCCASION_TYPE_META[firstType].dotClass}`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ContactFormDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  AlarmClock,
  Check,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { useWishly } from "@/hooks/use-wishly";
import { formatDaysRemaining, OCCASION_TYPE_META } from "@/lib/dates";
import {
  formatOffsetLabel,
  STANDARD_REMINDER_OFFSETS,
} from "@/lib/reminders";
import { cn } from "@/lib/utils";

export default function RemindersPage() {
  const {
    isHydrated,
    data,
    computedReminders,
    completeReminder,
    uncompleteReminder,
    snoozeReminder,
    updateReminderPreferences,
  } = useWishly();

  const [tab, setTab] = React.useState<"upcoming" | "completed">("upcoming");
  const [customDayInput, setCustomDayInput] = React.useState("");

  const dueAndUpcoming = React.useMemo(
    () => computedReminders.filter((r) => !r.isCompleted),
    [computedReminders]
  );

  const completedList = React.useMemo(
    () => computedReminders.filter((r) => r.isCompleted),
    [computedReminders]
  );

  const toggleStandardOffset = (offset: number) => {
    const current = data.reminderPreferences.defaultOffsets;
    const next = current.includes(offset)
      ? current.filter((d) => d !== offset)
      : [...current, offset].sort((a, b) => b - a);
    updateReminderPreferences({ defaultOffsets: next });
  };

  const addCustomOffset = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(customDayInput);
    if (!Number.isInteger(num) || num < 0 || num > 365) return;
    if (
      data.reminderPreferences.defaultOffsets.includes(num) ||
      data.reminderPreferences.customOffsets.includes(num)
    ) {
      setCustomDayInput("");
      return;
    }
    updateReminderPreferences({
      customOffsets: [...data.reminderPreferences.customOffsets, num].sort(
        (a, b) => b - a
      ),
    });
    setCustomDayInput("");
  };

  const removeCustomOffset = (offset: number) => {
    updateReminderPreferences({
      customOffsets: data.reminderPreferences.customOffsets.filter(
        (d) => d !== offset
      ),
    });
  };

  if (!isHydrated) {
    return <div className="h-96 rounded-3xl bg-muted/60 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Reminders
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configure automatic reminder schedules, snooze upcoming alerts, or
          review completed ones.
        </p>
      </div>

      {/* Global Reminder Schedule Configuration */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4.5 w-4.5 text-purple-500" />
            Default Reminder Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {STANDARD_REMINDER_OFFSETS.map((offset) => {
              const active =
                data.reminderPreferences.defaultOffsets.includes(offset);
              return (
                <button
                  key={offset}
                  type="button"
                  onClick={() => toggleStandardOffset(offset)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white border-transparent shadow-sm"
                      : "bg-muted/40 text-muted-foreground border-border hover:border-purple-300"
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  {formatOffsetLabel(offset)}
                </button>
              );
            })}

            {data.reminderPreferences.customOffsets.map((offset) => (
              <span
                key={offset}
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 px-3 py-1.5 text-xs font-semibold"
              >
                {formatOffsetLabel(offset)}
                <button
                  type="button"
                  onClick={() => removeCustomOffset(offset)}
                  aria-label={`Remove ${offset} days reminder`}
                  className="hover:text-rose-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>

          <form
            onSubmit={addCustomOffset}
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60"
          >
            <Input
              type="number"
              min={0}
              max={365}
              value={customDayInput}
              onChange={(e) => setCustomDayInput(e.target.value)}
              placeholder="Custom days before (e.g. 14)"
              className="w-60 h-9 text-xs"
            />
            <Button type="submit" variant="secondary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add Custom Schedule
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("upcoming")}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
            tab === "upcoming"
              ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm"
              : "bg-card border border-border text-muted-foreground hover:text-foreground"
          )}
        >
          Upcoming & Due ({dueAndUpcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("completed")}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
            tab === "completed"
              ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm"
              : "bg-card border border-border text-muted-foreground hover:text-foreground"
          )}
        >
          Completed ({completedList.length})
        </button>
      </div>

      {/* Reminder List */}
      {tab === "upcoming" ? (
        dueAndUpcoming.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-7 w-7" />}
            title="No upcoming reminders"
            description="Add contacts with occasions or enable reminder offsets above to see automatic reminders here."
          />
        ) : (
          <div className="space-y-3">
            {dueAndUpcoming.map((reminder) => {
              const meta = OCCASION_TYPE_META[reminder.occasion.type];
              return (
                <Card
                  key={reminder.id}
                  className={cn(
                    "transition-all",
                    reminder.isDueNow &&
                      "border-pink-300 dark:border-pink-700/70 bg-pink-50/30 dark:bg-pink-950/15"
                  )}
                >
                  <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <Avatar
                        name={reminder.contact.name}
                        src={reminder.contact.photoDataUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-sm text-foreground">
                            {reminder.contact.name}
                          </p>
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {reminder.occasion.label}
                          </span>
                          {reminder.isDueNow && (
                            <Badge variant="destructive">Due Now</Badge>
                          )}
                          {reminder.isSnoozed && (
                            <Badge variant="warning">
                              Snoozed until{" "}
                              {reminder.snoozedUntil
                                ? format(
                                    new Date(reminder.snoozedUntil),
                                    "MMM d, h:mm a"
                                  )
                                : ""}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Reminder:{" "}
                          <span className="font-semibold text-foreground">
                            {formatOffsetLabel(reminder.offsetDays)}
                          </span>{" "}
                          ({format(reminder.triggerDate, "MMM d, yyyy")}) ·
                          Event on{" "}
                          {format(reminder.nextDate, "MMM d, yyyy")} (
                          {formatDaysRemaining(reminder.daysUntilOccasion)})
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => snoozeReminder(reminder, 24)}
                        title="Snooze for 1 day"
                      >
                        <AlarmClock className="h-3.5 w-3.5" />
                        Snooze 1d
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => completeReminder(reminder)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : completedList.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-7 w-7" />}
          title="No completed reminders yet"
          description="Reminders you mark as completed will appear here for your reference."
        />
      ) : (
        <div className="space-y-3">
          {completedList.map((reminder) => (
            <Card key={reminder.id} className="opacity-85">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={reminder.contact.name}
                    src={reminder.contact.photoDataUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">
                      {reminder.contact.name} — {reminder.occasion.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatOffsetLabel(reminder.offsetDays)} · Completed{" "}
                      {reminder.completedAt
                        ? format(new Date(reminder.completedAt), "MMM d, h:mm a")
                        : ""}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => uncompleteReminder(reminder.id)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

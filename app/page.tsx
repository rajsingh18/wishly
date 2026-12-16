"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Cake,
  CalendarHeart,
  Clock,
  Gift,
  Heart,
  PartyPopper,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { ContactFormDialog } from "@/components/contacts/contact-form-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useWishly } from "@/hooks/use-wishly";
import {
  formatDaysRemaining,
  formatOrdinal,
  OCCASION_TYPE_META,
} from "@/lib/dates";
import type { OccasionOccurrence } from "@/types/wishly";

function MilestoneBadge({ item }: { item: OccasionOccurrence }) {
  if (item.turningAgeOrYear === undefined) return null;
  if (item.occasion.type === "birthday") {
    return (
      <Badge variant="pink">Turning {item.turningAgeOrYear}</Badge>
    );
  }
  return (
    <Badge variant="default">
      {formatOrdinal(item.turningAgeOrYear)} Year
    </Badge>
  );
}

export default function DashboardPage() {
  const {
    isHydrated,
    data,
    upcomingOccurrences,
    computedReminders,
    loadSampleData,
  } = useWishly();
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const stats = React.useMemo(() => {
    const totalContacts = data.contacts.length;
    const upcomingBirthdays = upcomingOccurrences.filter(
      (o) => o.occasion.type === "birthday"
    ).length;
    const upcomingAnniversaries = upcomingOccurrences.filter(
      (o) =>
        o.occasion.type === "wedding_anniversary" ||
        o.occasion.type === "relationship_anniversary"
    ).length;
    const thisMonth = upcomingOccurrences.filter((o) => o.isThisMonth);
    const todayList = upcomingOccurrences.filter((o) => o.isToday);
    const next7Days = upcomingOccurrences.filter((o) => o.isNext7Days);

    return {
      totalContacts,
      upcomingBirthdays,
      upcomingAnniversaries,
      thisMonth,
      todayList,
      next7Days,
    };
  }, [data.contacts.length, upcomingOccurrences]);

  const currentMonthBirthdays = React.useMemo(
    () =>
      upcomingOccurrences.filter(
        (o) => o.isThisMonth && o.occasion.type === "birthday"
      ),
    [upcomingOccurrences]
  );

  const dueRemindersCount = React.useMemo(
    () => computedReminders.filter((r) => r.isDueNow).length,
    [computedReminders]
  );

  if (!isHydrated) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-muted/60" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-muted/60" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Contacts",
      value: stats.totalContacts,
      icon: Users,
      gradient: "from-violet-500 to-purple-600",
      bg: "bg-violet-50 dark:bg-violet-950/40",
    },
    {
      label: "Upcoming Birthdays",
      value: stats.upcomingBirthdays,
      icon: Cake,
      gradient: "from-fuchsia-500 to-pink-500",
      bg: "bg-fuchsia-50 dark:bg-fuchsia-950/40",
    },
    {
      label: "Upcoming Anniversaries",
      value: stats.upcomingAnniversaries,
      icon: Heart,
      gradient: "from-rose-500 to-pink-500",
      bg: "bg-rose-50 dark:bg-rose-950/40",
    },
    {
      label: "Celebrations This Month",
      value: stats.thisMonth.length,
      icon: CalendarHeart,
      gradient: "from-purple-500 to-indigo-500",
      bg: "bg-purple-50 dark:bg-purple-950/40",
    },
    {
      label: "Today's Celebrations",
      value: stats.todayList.length,
      icon: PartyPopper,
      gradient: "from-pink-500 to-amber-500",
      bg: "bg-pink-50 dark:bg-pink-950/40",
    },
    {
      label: "Next 7 Days",
      value: stats.next7Days.length,
      icon: Clock,
      gradient: "from-indigo-500 to-violet-600",
      bg: "bg-indigo-50 dark:bg-indigo-950/40",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-purple-200/70 dark:border-purple-800/40 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 p-6 sm:p-8 text-white shadow-xl shadow-purple-500/20"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-pink-300/20 blur-2xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-semibold mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              {format(new Date(), "EEEE, MMMM d, yyyy")}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome to Wishly
            </h1>
            <p className="mt-1 text-sm sm:text-base text-white/85 max-w-xl">
              Every special day, remembered.{" "}
              {stats.todayList.length > 0
                ? `You have ${stats.todayList.length} celebration${
                    stats.todayList.length === 1 ? "" : "s"
                  } happening today!`
                : stats.next7Days.length > 0
                ? `${stats.next7Days.length} celebration${
                    stats.next7Days.length === 1 ? "" : "s"
                  } coming up in the next 7 days.`
                : "Keep your loved ones' milestones close and never miss a moment."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {dueRemindersCount > 0 && (
              <Link href="/reminders">
                <Button
                  variant="secondary"
                  className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-md"
                >
                  <Clock className="h-4 w-4" />
                  {dueRemindersCount} Due Reminder
                  {dueRemindersCount === 1 ? "" : "s"}
                </Button>
              </Link>
            )}
            <Button
              onClick={() => setDialogOpen(true)}
              className="bg-white text-purple-700 hover:bg-white/95 shadow-lg shadow-purple-950/20"
            >
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <Card className="h-full hover:shadow-md hover:border-purple-200 dark:hover:border-purple-800/60 transition-all">
                <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-snug">
                      {stat.label}
                    </p>
                    <p className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br ${stat.gradient} text-white shadow-md`}
                  >
                    <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Empty State or Celebration Lists */}
      {data.contacts.length === 0 ? (
        <EmptyState
          icon={<Gift className="h-7 w-7" />}
          title="No celebrations saved yet"
          description="Add your first family member, friend, or partner to start tracking birthdays, wedding anniversaries, and personal milestones."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Your First Contact
            </Button>
          }
          secondaryAction={
            <Button variant="secondary" onClick={loadSampleData}>
              <Sparkles className="h-4 w-4" />
              Load Sample Celebrations
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Current Month's Upcoming Birthdays */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>
                  {format(new Date(), "MMMM")} Upcoming Birthdays
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Showing only upcoming birthdays for the current month
                </p>
              </div>
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
              >
                View Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentMonthBirthdays.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <Cake className="mx-auto h-7 w-7 text-muted-foreground/60 mb-2" />
                  <p className="text-sm font-medium text-foreground">
                    No upcoming birthdays left in {format(new Date(), "MMMM")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Check the Calendar or Contacts page to see celebrations in
                    future months.
                  </p>
                </div>
              ) : (
                currentMonthBirthdays.map((item) => {
                  const meta = OCCASION_TYPE_META[item.occasion.type];
                  return (
                    <div
                      key={item.occasion.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/70 border-l-4 ${meta.borderClass} bg-muted/25 p-3.5 hover:bg-muted/50 transition-colors`}
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <Avatar
                          name={item.contact.name}
                          src={item.contact.photoDataUrl}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <p className="font-bold text-sm text-foreground break-words leading-snug">
                              {item.contact.name}
                            </p>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              {item.occasion.label}
                            </span>
                            <MilestoneBadge item={item} />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {format(item.nextDate, "EEEE, MMM d, yyyy")}
                            {item.isFeb29Adjusted &&
                              " (Feb 29 celebrated on Feb 28)"}
                          </p>
                        </div>
                      </div>

                      <div className="flex sm:block justify-end shrink-0">
                        <span
                          className={`inline-flex items-center rounded-xl px-2.5 py-1 text-xs font-bold ${
                            item.isToday
                              ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm"
                              : item.isNext7Days
                              ? "bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {formatDaysRemaining(item.daysRemaining)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right Column: Today's Spotlight & Next 7 Days */}
          <div className="space-y-6">
            <Card className="border-pink-200/70 dark:border-pink-800/40 bg-gradient-to-b from-pink-50/60 to-card dark:from-pink-950/20 dark:to-card">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <PartyPopper className="h-5 w-5 text-pink-500" />
                  Today&apos;s Celebrations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats.todayList.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3">
                    No celebrations scheduled for today. Check the upcoming
                    list for what&apos;s next!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {stats.todayList.map((item) => (
                      <div
                        key={item.occasion.id}
                        className="rounded-2xl bg-card border border-pink-200/70 dark:border-pink-800/40 p-3.5 shadow-xs"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={item.contact.name}
                            src={item.contact.photoDataUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-foreground truncate">
                              {item.contact.name}
                            </p>
                            <p className="text-xs text-pink-600 dark:text-pink-400 font-semibold">
                              {item.occasion.label}
                              {item.turningAgeOrYear !== undefined
                                ? item.occasion.type === "birthday"
                                  ? ` · Turning ${item.turningAgeOrYear}`
                                  : ` · ${formatOrdinal(
                                      item.turningAgeOrYear
                                    )} Year`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-5 w-5 text-purple-500" />
                  Next 7 Days
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats.next7Days.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3">
                    Nothing in the next 7 days. Enjoy the calm!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {stats.next7Days.map((item) => (
                      <div
                        key={item.occasion.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {item.contact.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {item.occasion.label} ·{" "}
                            {format(item.nextDate, "MMM d")}
                          </p>
                        </div>
                        <Badge variant="pink">
                          {formatDaysRemaining(item.daysRemaining)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ContactFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}

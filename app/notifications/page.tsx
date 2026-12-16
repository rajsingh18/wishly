"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  Bell,
  BellRing,
  CheckCheck,
  Info,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { useWishly } from "@/hooks/use-wishly";
import { triggerBrowserNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const {
    isHydrated,
    data,
    unreadCount,
    notificationPermission,
    requestNotifications,
    runNotificationCheck,
    updateReminderPreferences,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotificationHistory,
    pushToast,
  } = useWishly();

  const handleCheckNow = () => {
    const count = runNotificationCheck();
    if (count === 0) {
      pushToast({
        title: "All caught up",
        body: "No new due reminders to notify right now.",
        type: "info",
      });
    }
  };

  const handleTestNotification = () => {
    const sent = triggerBrowserNotification(
      "Wishly Test Alert",
      "Every special day, remembered. Browser notifications are working!"
    );
    pushToast({
      title: "Wishly Test Alert",
      body: sent
        ? "Sent both an in-app alert and a browser notification."
        : "Sent an in-app alert. Enable browser permission for OS-level notifications.",
      type: "success",
    });
  };

  if (!isHydrated) {
    return <div className="h-96 rounded-3xl bg-muted/60 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browser & in-app alerts checked automatically on startup and while
            Wishly is open.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCheckNow}>
            <RefreshCw className="h-3.5 w-3.5" />
            Check Due Reminders
          </Button>
          <Button variant="secondary" size="sm" onClick={handleTestNotification}>
            <Send className="h-3.5 w-3.5" />
            Test Alert
          </Button>
        </div>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-purple-200/80 dark:border-purple-800/50 bg-purple-50/70 dark:bg-purple-950/30 p-4">
        <Info className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-purple-950 dark:text-purple-100 leading-relaxed">
          <span className="font-bold">How notifications work:</span> Wishly
          checks due reminders when you open the app and periodically while the
          tab remains open, persisting notification history in{" "}
          <span className="font-semibold">Supabase PostgreSQL</span> to prevent
          duplicates. Browser notifications cannot be guaranteed when your
          browser is completely closed without a background push service.
        </div>
      </div>

      {/* Notification Preferences */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Notification Controls</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/70 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold">Browser Notifications</p>
                <Badge
                  variant={
                    notificationPermission === "granted"
                      ? "success"
                      : notificationPermission === "denied"
                      ? "destructive"
                      : "outline"
                  }
                >
                  {notificationPermission === "unsupported"
                    ? "Not Supported"
                    : `Permission: ${notificationPermission}`}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Show native desktop/browser alerts via the Web Notifications API
                while Wishly is open.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {notificationPermission !== "granted" &&
                notificationPermission !== "unsupported" && (
                  <Button size="sm" onClick={requestNotifications}>
                    <BellRing className="h-3.5 w-3.5" />
                    Request Permission
                  </Button>
                )}
              <Switch
                aria-label="Toggle browser notifications"
                checked={data.reminderPreferences.browserNotificationsEnabled}
                disabled={notificationPermission !== "granted"}
                onCheckedChange={(checked) =>
                  updateReminderPreferences({
                    browserNotificationsEnabled: checked,
                  })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 p-4">
            <div>
              <p className="text-sm font-bold">In-App Notification Alerts</p>
              <p className="text-xs text-muted-foreground">
                Display floating celebration alerts inside Wishly when reminders
                become due.
              </p>
            </div>
            <Switch
              aria-label="Toggle in-app notification alerts"
              checked={data.reminderPreferences.inAppAlertsEnabled}
              onCheckedChange={(checked) =>
                updateReminderPreferences({ inAppAlertsEnabled: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">
              Notification History{" "}
              {unreadCount > 0 && (
                <Badge variant="pink" className="ml-2">
                  {unreadCount} unread
                </Badge>
              )}
            </CardTitle>
          </div>
          {data.notificationHistory.length > 0 && (
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllNotificationsRead}
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearNotificationHistory}
                className="text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {data.notificationHistory.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-7 w-7" />}
              title="No notifications triggered yet"
              description="When a reminder reaches its scheduled date, it will be logged here and won't be duplicated."
            />
          ) : (
            <div className="space-y-2.5">
              {data.notificationHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => markNotificationRead(item.id)}
                  className={cn(
                    "flex items-start justify-between gap-4 rounded-2xl border p-4 transition-colors cursor-pointer",
                    item.read
                      ? "border-border/60 bg-muted/20 opacity-80"
                      : "border-purple-200 dark:border-purple-800/60 bg-purple-50/50 dark:bg-purple-950/30"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={cn(
                        "mt-1 h-2.5 w-2.5 rounded-full shrink-0",
                        item.read ? "bg-muted-foreground/30" : "bg-pink-500"
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.body}
                      </p>
                      <p className="text-[11px] text-muted-foreground/80 mt-1.5">
                        {format(new Date(item.triggeredAt), "MMM d, yyyy · h:mm a")}{" "}
                        · Channel: {item.channel}
                      </p>
                    </div>
                  </div>
                  {!item.read && <Badge variant="pink">New</Badge>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

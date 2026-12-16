"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarDays,
  Clock,
  LayoutDashboard,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useWishly } from "@/hooks/use-wishly";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/reminders", label: "Reminders", icon: Clock },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    data,
    unreadCount,
    updateUIPreferences,
    toasts,
    dismissToast,
  } = useWishly();

  const isDark = data.uiPreferences.theme === "dark";

  const toggleTheme = () => {
    updateUIPreferences({ theme: isDark ? "light" : "dark" });
  };

  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      {/* Subtle ambient background gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-purple-300/20 dark:bg-purple-800/15 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-pink-300/20 dark:bg-pink-800/15 blur-3xl" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border/70 bg-card/75 backdrop-blur-xl px-4 py-6 z-30">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 bg-clip-text text-transparent">
              Wishly
            </span>
            <p className="text-[11px] font-medium text-muted-foreground leading-tight">
              Every special day, remembered.
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150",
                  isActive
                    ? "text-white shadow-md shadow-purple-500/20"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 -z-10"
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  {item.label}
                </span>
                {item.href === "/notifications" && unreadCount > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      isActive
                        ? "bg-white/25 text-white"
                        : "bg-pink-500 text-white"
                    )}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-border/60 space-y-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {isDark ? (
                <Moon className="h-4 w-4 text-purple-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              {isDark ? "Dark Mode" : "Light Mode"}
            </span>
            <span className="text-xs text-muted-foreground">Switch</span>
          </button>

          <div className="rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/40 dark:to-pink-950/30 border border-purple-200/60 dark:border-purple-800/40 p-3.5">
            <p className="text-xs font-semibold text-purple-900 dark:text-purple-200">
              Synced with Supabase
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
              Contacts, occasions, and reminders are persisted via Django &amp;
              Supabase PostgreSQL.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-border/70 bg-card/85 backdrop-blur-xl px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-md shadow-purple-500/20">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-violet-600 to-pink-500 bg-clip-text text-transparent">
              Wishly
            </span>
            <p className="text-[10px] text-muted-foreground leading-none">
              Every special day, remembered.
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-muted/50 text-foreground cursor-pointer"
          >
            {isDark ? (
              <Moon className="h-4 w-4 text-purple-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-68 pb-24 lg:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border/70 bg-card/90 backdrop-blur-xl px-1.5 py-1.5"
      >
        <div className="grid grid-cols-6 gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 text-[10px] font-semibold transition-colors",
                  isActive
                    ? "text-purple-600 dark:text-pink-400 bg-purple-50/80 dark:bg-purple-950/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div className="relative">
                  <Icon className="h-4.5 w-4.5" />
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[9px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* In-app Toast Notifications */}
      <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-purple-200/80 dark:border-purple-800/60 bg-card/95 backdrop-blur-xl p-4 shadow-xl shadow-purple-950/15"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 text-white">
                <Bell className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-foreground">
                  {toast.title}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {toast.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss alert"
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

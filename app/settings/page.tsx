"use client";

import * as React from "react";
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useWishly } from "@/hooks/use-wishly";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const {
    isHydrated,
    data,
    updateUIPreferences,
    updateReminderPreferences,
    exportBackup,
    importBackup,
    exportCsv,
    clearAllData,
    loadSampleData,
    pushToast,
  } = useWishly();

  const [clearConfirmOpen, setClearConfirmOpen] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await importBackup(text);
      if (!result.ok) {
        pushToast({
          title: "Import failed",
          body: result.error || "Invalid backup file.",
          type: "warning",
        });
      }
    } catch {
      pushToast({
        title: "Import failed",
        body: "Could not read the selected file.",
        type: "warning",
      });
    } finally {
      e.target.value = "";
    }
  };

  if (!isHydrated) {
    return <div className="h-96 rounded-3xl bg-muted/60 animate-pulse" />;
  }

  const themes = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Customize your Wishly theme, check intervals, and Supabase database
          backups.
        </p>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>
            Choose how Wishly looks across desktop and mobile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {themes.map((t) => {
              const Icon = t.icon;
              const active = data.uiPreferences.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateUIPreferences({ theme: t.id })}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "border-purple-500 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/60 dark:to-pink-950/40 text-purple-700 dark:text-purple-200 ring-2 ring-purple-500/30"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Reminder Polling Interval */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reminder Check Frequency</CardTitle>
          <CardDescription>
            How often Wishly checks for due reminders while the app remains
            open.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-w-xs space-y-2">
          <Label htmlFor="check-interval">Check interval</Label>
          <Select
            id="check-interval"
            value={String(data.reminderPreferences.checkIntervalMinutes)}
            onChange={(e) =>
              updateReminderPreferences({
                checkIntervalMinutes: Number(e.target.value),
              })
            }
          >
            <option value="1">Every 1 minute</option>
            <option value="5">Every 5 minutes</option>
            <option value="15">Every 15 minutes</option>
            <option value="30">Every 30 minutes</option>
            <option value="60">Every 60 minutes</option>
          </Select>
        </CardContent>
      </Card>

      {/* Data & Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Data &amp; Backup (Supabase via Django)
          </CardTitle>
          <CardDescription>
            Currently storing{" "}
            <span className="font-semibold text-foreground">
              {data.contacts.length}
            </span>{" "}
            contacts,{" "}
            <span className="font-semibold text-foreground">
              {data.occasions.length}
            </span>{" "}
            occasions, and{" "}
            <span className="font-semibold text-foreground">
              {data.notificationHistory.length}
            </span>{" "}
            notification logs in Supabase PostgreSQL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={exportBackup}>
              <Download className="h-4 w-4" />
              Export Backup (JSON)
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Import Backup (JSON)
            </Button>

            <Button
              variant="outline"
              onClick={exportCsv}
              disabled={data.contacts.length === 0}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Contacts (CSV)
            </Button>

            <Button variant="ghost" onClick={loadSampleData}>
              <Sparkles className="h-4 w-4" />
              Load Sample Data
            </Button>
          </div>

          <div className="pt-4 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Danger Zone
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permanently erase all contacts, occasions, reminders, and
                preferences from your Supabase database.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => setClearConfirmOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Clear All Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clear Confirmation */}
      <Dialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear All Wishly Data?"
        description="This will permanently delete all contacts, occasions, reminder history, and settings from your Supabase database. Consider exporting a JSON backup first."
        className="max-w-md"
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => setClearConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              clearAllData();
              setClearConfirmOpen(false);
            }}
          >
            Yes, Clear Everything
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

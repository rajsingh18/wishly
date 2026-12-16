"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { Camera, Plus, Trash2, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWishly, type ContactInput } from "@/hooks/use-wishly";
import { formatOffsetLabel, STANDARD_REMINDER_OFFSETS } from "@/lib/reminders";
import type { Contact, Occasion, OccasionType } from "@/types/wishly";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const occasionSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum([
      "birthday",
      "wedding_anniversary",
      "relationship_anniversary",
      "custom",
    ]),
    label: z.string().min(1, "Occasion label is required").max(60),
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
    year: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val || val.trim() === "") return true;
          const n = Number(val);
          return Number.isInteger(n) && n >= 1900 && n <= 2100;
        },
        { message: "Year must be between 1900 and 2100" }
      ),
    reminderOffsets: z.array(z.number()).optional(),
  })
  .refine(
    (val) => {
      const maxByMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      return val.day <= maxByMonth[val.month - 1];
    },
    {
      message: "Invalid day for selected month",
      path: ["day"],
    }
  );

const contactFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  phone: z.string().max(30).optional(),
  relationship: z.enum(["family", "friend", "partner", "colleague", "other"]),
  relationshipDetail: z.string().max(60).optional(),
  photoDataUrl: z.string().optional(),
  notes: z.string().max(500).optional(),
  occasions: z
    .array(occasionSchema)
    .min(1, "Add at least one birthday or anniversary"),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const DEFAULT_LABELS: Record<OccasionType, string> = {
  birthday: "Birthday",
  wedding_anniversary: "Wedding Anniversary",
  relationship_anniversary: "Relationship Anniversary",
  custom: "Special Day",
};

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface ContactFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingContact?: Contact | null;
  existingOccasions?: Occasion[];
}

const EMPTY_OCCASIONS: Occasion[] = [];

export function ContactFormDialog({
  open,
  onOpenChange,
  editingContact,
  existingOccasions = EMPTY_OCCASIONS,
}: ContactFormDialogProps) {
  const { addContact, updateContact } = useWishly();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const defaultValues = React.useMemo<ContactFormValues>(() => {
    if (editingContact) {
      return {
        name: editingContact.name,
        phone: editingContact.phone ?? "",
        relationship: editingContact.relationship,
        relationshipDetail: editingContact.relationshipDetail ?? "",
        photoDataUrl: editingContact.photoDataUrl ?? "",
        notes: editingContact.notes ?? "",
        occasions:
          existingOccasions.length > 0
            ? existingOccasions.map((o) => ({
                id: o.id,
                type: o.type,
                label: o.label,
                month: o.month,
                day: o.day,
                year: o.year ? String(o.year) : "",
                reminderOffsets: o.reminderOffsets ?? [],
              }))
            : [
                {
                  type: "birthday",
                  label: "Birthday",
                  month: 1,
                  day: 1,
                  year: "",
                  reminderOffsets: [],
                },
              ],
      };
    }

    const today = new Date();
    return {
      name: "",
      phone: "",
      relationship: "friend",
      relationshipDetail: "",
      photoDataUrl: "",
      notes: "",
      occasions: [
        {
          type: "birthday",
          label: "Birthday",
          month: today.getMonth() + 1,
          day: today.getDate(),
          year: "",
          reminderOffsets: [],
        },
      ],
    };
  }, [editingContact, existingOccasions]);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues,
  });

  const resetForm = form.reset;
  const prevOpenKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      prevOpenKeyRef.current = null;
      return;
    }
    const openKey = editingContact ? editingContact.id : "__new__";
    if (prevOpenKeyRef.current !== openKey) {
      prevOpenKeyRef.current = openKey;
      resetForm(defaultValues);
    }
  }, [open, editingContact, defaultValues, resetForm]);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "occasions",
  });

  const watchedName = form.watch("name");
  const watchedPhoto = form.watch("photoDataUrl");

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      form.setValue("photoDataUrl", dataUrl, { shouldDirty: true });
    } catch {
      // ignore invalid image
    }
  };

  const onSubmit = (values: ContactFormValues) => {
    const payload: ContactInput = {
      name: values.name,
      phone: values.phone || undefined,
      relationship: values.relationship,
      relationshipDetail: values.relationshipDetail || undefined,
      photoDataUrl: values.photoDataUrl || undefined,
      notes: values.notes || undefined,
      occasions: values.occasions.map((o) => ({
        id: o.id,
        type: o.type,
        label: o.label,
        month: o.month,
        day: o.day,
        year:
          o.year && o.year.trim() !== "" ? Number(o.year.trim()) : undefined,
        reminderOffsets:
          o.reminderOffsets && o.reminderOffsets.length > 0
            ? o.reminderOffsets
            : undefined,
      })),
    };

    if (editingContact) {
      updateContact(editingContact.id, payload);
    } else {
      addContact(payload);
    }
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingContact ? "Edit Contact" : "Add New Contact"}
      description="Save someone special along with their birthdays, anniversaries, and custom reminders."
      className="max-w-2xl"
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Photo & Basic Info */}
        <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl bg-muted/40 p-4 border border-border/60">
          <div className="relative">
            <Avatar
              name={watchedName || "W"}
              src={watchedPhoto || undefined}
              size="xl"
              className="h-20 w-20 text-xl"
            />
            {watchedPhoto && (
              <button
                type="button"
                onClick={() => form.setValue("photoDataUrl", "")}
                aria-label="Remove photo"
                className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow cursor-pointer hover:bg-rose-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm font-semibold text-foreground">
              Profile Photo
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Optional. Automatically resized & saved locally in your browser.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-2.5"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="h-3.5 w-3.5" />
              {watchedPhoto ? "Change Photo" : "Upload Photo"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="contact-name">Full Name *</Label>
            <Input
              id="contact-name"
              placeholder="e.g. Maya Lin"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-rose-600">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-phone">Phone Number</Label>
            <Input
              id="contact-phone"
              placeholder="e.g. +1 (555) 234-8910"
              {...form.register("phone")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-relationship">Relationship</Label>
            <Select
              id="contact-relationship"
              {...form.register("relationship")}
            >
              <option value="family">Family</option>
              <option value="friend">Friend</option>
              <option value="partner">Partner</option>
              <option value="colleague">Colleague</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-detail">Relationship Detail</Label>
            <Input
              id="contact-detail"
              placeholder="e.g. Best Friend, Sister, Manager"
              {...form.register("relationshipDetail")}
            />
          </div>
        </div>

        {/* Occasions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-bold">
                Celebrations & Occasions *
              </Label>
              <p className="text-xs text-muted-foreground">
                Add birthdays, wedding anniversaries, or relationship milestones.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                append({
                  type: "birthday",
                  label: "Birthday",
                  month: 1,
                  day: 1,
                  year: "",
                  reminderOffsets: [],
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Occasion
            </Button>
          </div>

          {form.formState.errors.occasions?.root && (
            <p className="text-xs text-rose-600">
              {form.formState.errors.occasions.root.message}
            </p>
          )}

          <div className="space-y-3">
            {fields.map((field, idx) => {
              const currentOffsets =
                form.watch(`occasions.${idx}.reminderOffsets`) ?? [];

              return (
                <div
                  key={field.id}
                  className="rounded-2xl border border-border bg-muted/30 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                      Occasion #{idx + 1}
                    </span>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Type</Label>
                      <Select
                        {...form.register(`occasions.${idx}.type`, {
                          onChange: (e) => {
                            const nextType = e.target.value as OccasionType;
                            form.setValue(
                              `occasions.${idx}.label`,
                              DEFAULT_LABELS[nextType]
                            );
                          },
                        })}
                      >
                        <option value="birthday">Birthday</option>
                        <option value="wedding_anniversary">
                          Wedding Anniversary
                        </option>
                        <option value="relationship_anniversary">
                          Relationship Anniversary
                        </option>
                        <option value="custom">Custom Occasion</option>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label>Label</Label>
                      <Input
                        placeholder="e.g. Birthday"
                        {...form.register(`occasions.${idx}.label`)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="col-span-2 sm:col-span-1 space-y-1">
                      <Label>Month</Label>
                      <Select
                        {...form.register(`occasions.${idx}.month`, {
                          valueAsNumber: true,
                        })}
                      >
                        {MONTHS.map((m, mIdx) => (
                          <option key={m} value={mIdx + 1}>
                            {m}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label>Day</Label>
                      <Input
                        type="number"
                        min={1}
                        max={31}
                        {...form.register(`occasions.${idx}.day`, {
                          valueAsNumber: true,
                        })}
                      />
                      {form.formState.errors.occasions?.[idx]?.day && (
                        <p className="text-[11px] text-rose-600">
                          {form.formState.errors.occasions[idx]?.day?.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label>Year (optional)</Label>
                      <Input
                        type="number"
                        min={1900}
                        max={2100}
                        placeholder="e.g. 1995"
                        {...form.register(`occasions.${idx}.year`)}
                      />
                    </div>
                  </div>

                  {/* Per-occasion custom reminder schedule */}
                  <div className="pt-1">
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      Custom reminder schedule (leave unchecked to use global
                      defaults):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STANDARD_REMINDER_OFFSETS.map((offset) => {
                        const active = currentOffsets.includes(offset);
                        return (
                          <button
                            key={offset}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? currentOffsets.filter((v) => v !== offset)
                                : [...currentOffsets, offset];
                              form.setValue(
                                `occasions.${idx}.reminderOffsets`,
                                next
                              );
                            }}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                              active
                                ? "bg-purple-600 text-white border-purple-600"
                                : "bg-background text-muted-foreground border-border hover:border-purple-300"
                            }`}
                          >
                            {formatOffsetLabel(offset)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Personal Notes */}
        <div className="space-y-1.5">
          <Label htmlFor="contact-notes">Personal Notes & Gift Ideas</Label>
          <Textarea
            id="contact-notes"
            placeholder="Favorite cake flavor, gift ideas, clothing size, or special memories..."
            {...form.register("notes")}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-border/70">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit">
            {editingContact ? "Save Changes" : "Save Contact"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Edit3,
  Phone,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Users,
} from "lucide-react";
import { ContactFormDialog } from "@/components/contacts/contact-form-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useWishly } from "@/hooks/use-wishly";
import {
  formatDaysRemaining,
  formatOccasionDate,
  formatOrdinal,
  getNextOccurrence,
  OCCASION_TYPE_META,
} from "@/lib/dates";
import type { Contact, RelationshipType } from "@/types/wishly";

const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  family: "Family",
  friend: "Friend",
  partner: "Partner",
  colleague: "Colleague",
  other: "Other",
};

export default function ContactsPage() {
  const { isHydrated, data, deleteContact, loadSampleData } = useWishly();
  const [search, setSearch] = React.useState("");
  const [relationshipFilter, setRelationshipFilter] = React.useState<
    "all" | RelationshipType
  >("all");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingContact, setEditingContact] = React.useState<Contact | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = React.useState<Contact | null>(
    null
  );

  const occasionsByContact = React.useMemo(() => {
    const map = new Map<string, typeof data.occasions>();
    for (const occ of data.occasions) {
      const list = map.get(occ.contactId) ?? [];
      list.push(occ);
      map.set(occ.contactId, list);
    }
    return map;
  }, [data.occasions]);

  const filteredContacts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.contacts.filter((contact) => {
      if (
        relationshipFilter !== "all" &&
        contact.relationship !== relationshipFilter
      ) {
        return false;
      }
      if (!q) return true;
      const contactOccasions = occasionsByContact.get(contact.id) ?? [];
      const hay = [
        contact.name,
        contact.phone ?? "",
        contact.relationship,
        contact.relationshipDetail ?? "",
        contact.notes ?? "",
        ...contactOccasions.map((o) => o.label),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data.contacts, occasionsByContact, relationshipFilter, search]);

  const openAdd = () => {
    setEditingContact(null);
    setFormOpen(true);
  };

  const openEdit = (contact: Contact) => {
    setEditingContact(contact);
    setFormOpen(true);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 rounded-2xl bg-muted/60" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-muted/60" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Contacts
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your loved ones, their photos, notes, and multiple occasions.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Contact
        </Button>
      </div>

      {/* Search & Filter */}
      {data.contacts.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, relationship, notes, or occasion..."
              className="pl-10"
            />
          </div>
          <Select
            value={relationshipFilter}
            onChange={(e) =>
              setRelationshipFilter(
                e.target.value as "all" | RelationshipType
              )
            }
            className="sm:w-48"
            aria-label="Filter by relationship"
          >
            <option value="all">All Relationships</option>
            <option value="family">Family</option>
            <option value="friend">Friend</option>
            <option value="partner">Partner</option>
            <option value="colleague">Colleague</option>
            <option value="other">Other</option>
          </Select>
        </div>
      )}

      {/* List */}
      {data.contacts.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="Your address book is empty"
          description="Add people you care about along with their birthdays, wedding anniversaries, and personal notes."
          action={
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
          }
          secondaryAction={
            <Button variant="secondary" onClick={loadSampleData}>
              <Sparkles className="h-4 w-4" />
              Load Sample Celebrations
            </Button>
          }
        />
      ) : filteredContacts.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="No matching contacts"
          description="Try adjusting your search query or relationship filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setRelationshipFilter("all");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredContacts.map((contact, idx) => {
            const occasions = occasionsByContact.get(contact.id) ?? [];
            return (
              <motion.div
                key={contact.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.2) }}
              >
                <Card className="h-full hover:shadow-md hover:border-purple-200 dark:hover:border-purple-800/60 transition-all">
                  <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full gap-4">
                    <div className="space-y-4">
                      {/* Top Row */}
                      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <Avatar
                            name={contact.name}
                            src={contact.photoDataUrl}
                            size="lg"
                            className="h-11 w-11 sm:h-12 sm:w-12"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-base text-foreground break-words leading-snug">
                              {contact.name}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <Badge variant="default">
                                {RELATIONSHIP_LABELS[contact.relationship]}
                              </Badge>
                              {contact.relationshipDetail && (
                                <Badge variant="outline">
                                  {contact.relationshipDetail}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${contact.name}`}
                            onClick={() => openEdit(contact)}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${contact.name}`}
                            onClick={() => setConfirmDelete(contact)}
                            className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Phone & Notes */}
                      {(contact.phone || contact.notes) && (
                        <div className="space-y-1.5 text-xs text-muted-foreground">
                          {contact.phone && (
                            <p className="flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                              <span>{contact.phone}</span>
                            </p>
                          )}
                          {contact.notes && (
                            <p className="flex items-start gap-2">
                              <StickyNote className="h-3.5 w-3.5 text-pink-500 shrink-0 mt-0.5" />
                              <span className="line-clamp-2">
                                {contact.notes}
                              </span>
                            </p>
                          )}
                        </div>
                      )}

                      {/* Occasions */}
                      <div className="space-y-2 pt-2 border-t border-border/60">
                        {occasions.map((occ) => {
                          const meta = OCCASION_TYPE_META[occ.type];
                          const next = getNextOccurrence(occ, contact);
                          return (
                            <div
                              key={occ.id}
                              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl bg-muted/40 px-3 py-2.5"
                            >
                              <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                                <span
                                  className={`mt-1 sm:mt-0 h-2.5 w-2.5 rounded-full shrink-0 ${meta.dotClass}`}
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-foreground break-words">
                                    {occ.label}
                                    {next.turningAgeOrYear !== undefined &&
                                      (occ.type === "birthday"
                                        ? ` · Turning ${next.turningAgeOrYear}`
                                        : ` · ${formatOrdinal(
                                            next.turningAgeOrYear
                                          )} Year`)}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                    <Calendar className="h-3 w-3 shrink-0" />
                                    {formatOccasionDate(
                                      occ.month,
                                      occ.day,
                                      occ.year
                                    )}
                                  </p>
                                </div>
                              </div>
                              <Badge
                                variant={
                                  next.isToday || next.isNext7Days
                                    ? "pink"
                                    : "outline"
                                }
                                className="shrink-0 ml-auto"
                              >
                                {formatDaysRemaining(next.daysRemaining)}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <ContactFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingContact={editingContact}
        existingOccasions={
          editingContact
            ? occasionsByContact.get(editingContact.id) ?? []
            : []
        }
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        title="Delete Contact"
        description={`Are you sure you want to delete ${
          confirmDelete?.name ?? "this contact"
        }? All of their occasions and reminder history will also be removed.`}
        className="max-w-md"
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => setConfirmDelete(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (confirmDelete) {
                deleteContact(confirmDelete.id);
                setConfirmDelete(null);
              }
            }}
          >
            Delete Contact
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

from rest_framework import serializers
from .models import (
    CompletedReminder,
    Contact,
    NotificationHistoryItem,
    Occasion,
    ReminderPreference,
    SnoozedReminder,
    UIPreference,
)


def to_iso(dt):
    return dt.isoformat() if dt else None


def serialize_contact(c: Contact) -> dict:
    return {
        "id": c.id,
        "name": c.name,
        "phone": c.phone or None,
        "relationship": c.relationship,
        "relationshipDetail": c.relationship_detail or None,
        "photoDataUrl": c.photo_data_url or None,
        "notes": c.notes or None,
        "createdAt": to_iso(c.created_at),
        "updatedAt": to_iso(c.updated_at),
    }


def serialize_occasion(o: Occasion) -> dict:
    return {
        "id": o.id,
        "contactId": o.contact_id,
        "type": o.type,
        "label": o.label,
        "month": o.month,
        "day": o.day,
        "year": o.year,
        "reminderOffsets": o.reminder_offsets if o.reminder_offsets else None,
        "createdAt": to_iso(o.created_at),
        "updatedAt": to_iso(o.updated_at),
    }


def serialize_reminder_prefs(p: ReminderPreference) -> dict:
    return {
        "defaultOffsets": p.default_offsets,
        "customOffsets": p.custom_offsets,
        "browserNotificationsEnabled": p.browser_notifications_enabled,
        "inAppAlertsEnabled": p.in_app_alerts_enabled,
        "checkIntervalMinutes": p.check_interval_minutes,
    }


def serialize_completed(r: CompletedReminder) -> dict:
    return {
        "id": r.id,
        "occasionId": r.occasion_id,
        "contactId": r.contact_id,
        "occurrenceDate": r.occurrence_date,
        "offsetDays": r.offset_days,
        "completedAt": to_iso(r.completed_at),
    }


def serialize_snoozed(s: SnoozedReminder) -> dict:
    return {
        "id": s.id,
        "snoozedUntil": to_iso(s.snoozed_until),
    }


def serialize_notification(n: NotificationHistoryItem) -> dict:
    return {
        "id": n.id,
        "reminderKey": n.reminder_key,
        "occasionId": n.occasion_id,
        "contactId": n.contact_id,
        "title": n.title,
        "body": n.body,
        "triggeredAt": to_iso(n.triggered_at),
        "read": n.read,
        "channel": n.channel,
    }


def serialize_ui_prefs(u: UIPreference) -> dict:
    return {
        "theme": u.theme,
        "sidebarCollapsed": u.sidebar_collapsed,
        "calendarView": u.calendar_view,
    }


class OccasionInputSerializer(serializers.Serializer):
    id = serializers.CharField(required=False, allow_blank=True)
    type = serializers.ChoiceField(
        choices=[
            "birthday",
            "wedding_anniversary",
            "relationship_anniversary",
            "custom",
        ]
    )
    label = serializers.CharField(max_length=80)
    month = serializers.IntegerField(min_value=1, max_value=12)
    day = serializers.IntegerField(min_value=1, max_value=31)
    year = serializers.IntegerField(
        min_value=1900, max_value=2100, required=False, allow_null=True
    )
    reminderOffsets = serializers.ListField(
        child=serializers.IntegerField(min_value=0, max_value=365),
        required=False,
        allow_null=True,
    )


class ContactInputSerializer(serializers.Serializer):
    id = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=40, required=False, allow_blank=True, allow_null=True)
    relationship = serializers.ChoiceField(
        choices=["family", "friend", "partner", "colleague", "other"],
        default="friend",
    )
    relationshipDetail = serializers.CharField(
        max_length=100, required=False, allow_blank=True, allow_null=True
    )
    photoDataUrl = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    notes = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    occasions = OccasionInputSerializer(many=True, min_length=1)

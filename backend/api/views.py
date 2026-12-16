import uuid
from django.db import connection, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import (
    CompletedReminder,
    Contact,
    NotificationHistoryItem,
    Occasion,
    ReminderPreference,
    SnoozedReminder,
    UIPreference,
)
from .serializers import (
    ContactInputSerializer,
    serialize_completed,
    serialize_contact,
    serialize_notification,
    serialize_occasion,
    serialize_reminder_prefs,
    serialize_snoozed,
    serialize_ui_prefs,
)


def make_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def build_bootstrap_payload() -> dict:
    contacts = [serialize_contact(c) for c in Contact.objects.all()]
    occasions = [serialize_occasion(o) for o in Occasion.objects.all()]
    rem_prefs = serialize_reminder_prefs(ReminderPreference.get_solo())
    completed = [serialize_completed(r) for r in CompletedReminder.objects.all()]
    snoozed = [serialize_snoozed(s) for s in SnoozedReminder.objects.all()]
    notifications = [
        serialize_notification(n)
        for n in NotificationHistoryItem.objects.all()[:200]
    ]
    ui_prefs = serialize_ui_prefs(UIPreference.get_solo())
    return {
        "version": 1,
        "contacts": contacts,
        "occasions": occasions,
        "reminderPreferences": rem_prefs,
        "completedReminders": completed,
        "snoozedReminders": snoozed,
        "notificationHistory": notifications,
        "uiPreferences": ui_prefs,
    }


@api_view(["GET"])
def health(request):
    db_engine = connection.settings_dict.get("ENGINE", "")
    return Response({"ok": True, "engine": db_engine})


@api_view(["GET"])
def bootstrap(request):
    return Response(build_bootstrap_payload())


@api_view(["POST"])
def create_contact(request):
    serializer = ContactInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    now = timezone.now()

    with transaction.atomic():
        contact_id = data.get("id") or make_id("contact")
        contact = Contact.objects.create(
            id=contact_id,
            name=data["name"].strip(),
            phone=(data.get("phone") or "").strip() or None,
            relationship=data["relationship"],
            relationship_detail=(data.get("relationshipDetail") or "").strip()
            or None,
            photo_data_url=data.get("photoDataUrl") or None,
            notes=(data.get("notes") or "").strip() or None,
            created_at=now,
            updated_at=now,
        )

        created_occasions = []
        for occ in data["occasions"]:
            occ_obj = Occasion.objects.create(
                id=occ.get("id") or make_id("occ"),
                contact=contact,
                type=occ["type"],
                label=occ["label"].strip(),
                month=occ["month"],
                day=occ["day"],
                year=occ.get("year"),
                reminder_offsets=occ.get("reminderOffsets") or None,
                created_at=now,
                updated_at=now,
            )
            created_occasions.append(serialize_occasion(occ_obj))

    return Response(
        {
            "contact": serialize_contact(contact),
            "occasions": created_occasions,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["PUT", "DELETE"])
def contact_detail(request, contact_id: str):
    try:
        contact = Contact.objects.get(id=contact_id)
    except Contact.DoesNotExist:
        return Response(
            {"error": "Contact not found"}, status=status.HTTP_404_NOT_FOUND
        )

    if request.method == "DELETE":
        with transaction.atomic():
            NotificationHistoryItem.objects.filter(contact_id=contact_id).delete()
            contact.delete()
        return Response({"deleted": True})

    serializer = ContactInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    now = timezone.now()

    with transaction.atomic():
        contact.name = data["name"].strip()
        contact.phone = (data.get("phone") or "").strip() or None
        contact.relationship = data["relationship"]
        contact.relationship_detail = (
            data.get("relationshipDetail") or ""
        ).strip() or None
        contact.photo_data_url = data.get("photoDataUrl") or None
        contact.notes = (data.get("notes") or "").strip() or None
        contact.updated_at = now
        contact.save()

        existing_map = {
            o.id: o for o in Occasion.objects.filter(contact=contact)
        }
        incoming_ids = set()
        updated_occasions = []

        for occ in data["occasions"]:
            occ_id = occ.get("id") or make_id("occ")
            incoming_ids.add(occ_id)
            existing = existing_map.get(occ_id)
            if existing:
                existing.type = occ["type"]
                existing.label = occ["label"].strip()
                existing.month = occ["month"]
                existing.day = occ["day"]
                existing.year = occ.get("year")
                existing.reminder_offsets = occ.get("reminderOffsets") or None
                existing.updated_at = now
                existing.save()
                updated_occasions.append(serialize_occasion(existing))
            else:
                new_occ = Occasion.objects.create(
                    id=occ_id,
                    contact=contact,
                    type=occ["type"],
                    label=occ["label"].strip(),
                    month=occ["month"],
                    day=occ["day"],
                    year=occ.get("year"),
                    reminder_offsets=occ.get("reminderOffsets") or None,
                    created_at=now,
                    updated_at=now,
                )
                updated_occasions.append(serialize_occasion(new_occ))

        # Remove occasions no longer present
        to_delete = [oid for oid in existing_map if oid not in incoming_ids]
        if to_delete:
            Occasion.objects.filter(id__in=to_delete).delete()

    return Response(
        {
            "contact": serialize_contact(contact),
            "occasions": updated_occasions,
        }
    )


@api_view(["POST"])
def complete_reminder(request):
    rem_id = request.data.get("id")
    occasion_id = request.data.get("occasionId")
    contact_id = request.data.get("contactId")
    occurrence_date = request.data.get("occurrenceDate")
    offset_days = request.data.get("offsetDays", 0)

    if not rem_id or not occasion_id or not contact_id or not occurrence_date:
        return Response(
            {"error": "Missing required reminder fields"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    obj, _ = CompletedReminder.objects.get_or_create(
        id=rem_id,
        defaults={
            "occasion_id": occasion_id,
            "contact_id": contact_id,
            "occurrence_date": occurrence_date,
            "offset_days": int(offset_days),
            "completed_at": timezone.now(),
        },
    )
    SnoozedReminder.objects.filter(id=rem_id).delete()
    return Response(serialize_completed(obj), status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
def uncomplete_reminder(request, reminder_id: str):
    CompletedReminder.objects.filter(id=reminder_id).delete()
    return Response({"deleted": True})


@api_view(["POST"])
def snooze_reminder(request):
    rem_id = request.data.get("id")
    snoozed_until_raw = request.data.get("snoozedUntil")
    if not rem_id or not snoozed_until_raw:
        return Response(
            {"error": "Missing id or snoozedUntil"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    snoozed_dt = parse_datetime(snoozed_until_raw) or timezone.now()
    obj, _ = SnoozedReminder.objects.update_or_create(
        id=rem_id,
        defaults={"snoozed_until": snoozed_dt},
    )
    return Response(serialize_snoozed(obj))


@api_view(["PATCH"])
def update_reminder_preferences(request):
    prefs = ReminderPreference.get_solo()
    if "defaultOffsets" in request.data:
        prefs.default_offsets = request.data["defaultOffsets"]
    if "customOffsets" in request.data:
        prefs.custom_offsets = request.data["customOffsets"]
    if "browserNotificationsEnabled" in request.data:
        prefs.browser_notifications_enabled = bool(
            request.data["browserNotificationsEnabled"]
        )
    if "inAppAlertsEnabled" in request.data:
        prefs.in_app_alerts_enabled = bool(request.data["inAppAlertsEnabled"])
    if "checkIntervalMinutes" in request.data:
        prefs.check_interval_minutes = max(
            1, min(1440, int(request.data["checkIntervalMinutes"]))
        )
    prefs.save()
    return Response(serialize_reminder_prefs(prefs))


@api_view(["PATCH"])
def update_ui_preferences(request):
    ui = UIPreference.get_solo()
    if "theme" in request.data and request.data["theme"] in (
        "light",
        "dark",
        "system",
    ):
        ui.theme = request.data["theme"]
    if "sidebarCollapsed" in request.data:
        ui.sidebar_collapsed = bool(request.data["sidebarCollapsed"])
    if "calendarView" in request.data and request.data["calendarView"] in (
        "month",
        "year",
    ):
        ui.calendar_view = request.data["calendarView"]
    ui.save()
    return Response(serialize_ui_prefs(ui))


@api_view(["POST"])
def batch_notifications(request):
    items = request.data.get("items", [])
    if not isinstance(items, list):
        return Response({"created": []})

    created = []
    for item in items:
        key = item.get("reminderKey")
        if not key:
            continue
        obj, was_created = NotificationHistoryItem.objects.get_or_create(
            reminder_key=key,
            defaults={
                "id": item.get("id") or make_id("notif"),
                "occasion_id": item.get("occasionId", ""),
                "contact_id": item.get("contactId", ""),
                "title": item.get("title", ""),
                "body": item.get("body", ""),
                "triggered_at": parse_datetime(item.get("triggeredAt", ""))
                or timezone.now(),
                "read": bool(item.get("read", False)),
                "channel": item.get("channel", "in-app"),
            },
        )
        if was_created:
            created.append(serialize_notification(obj))

    return Response({"created": created}, status=status.HTTP_201_CREATED)


@api_view(["PATCH"])
def mark_notification_read(request, notif_id: str):
    NotificationHistoryItem.objects.filter(id=notif_id).update(read=True)
    return Response({"ok": True})


@api_view(["POST"])
def mark_all_notifications_read(request):
    NotificationHistoryItem.objects.filter(read=False).update(read=True)
    return Response({"ok": True})


@api_view(["DELETE"])
def clear_notifications(request):
    NotificationHistoryItem.objects.all().delete()
    return Response({"cleared": True})


@api_view(["POST"])
def import_data(request):
    """
    Imports a Wishly JSON backup or migrates existing localStorage data into Supabase.
    Supports mode='merge' (default for localStorage migration) or mode='replace'.
    """
    payload = request.data
    if not isinstance(payload, dict):
        return Response(
            {"error": "Invalid JSON payload"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    mode = request.query_params.get("mode", "merge")
    contacts_in = payload.get("contacts", [])
    occasions_in = payload.get("occasions", [])
    completed_in = payload.get("completedReminders", [])
    snoozed_in = payload.get("snoozedReminders", [])
    notifs_in = payload.get("notificationHistory", [])
    rem_prefs_in = payload.get("reminderPreferences")
    ui_prefs_in = payload.get("uiPreferences")

    with transaction.atomic():
        if mode == "replace":
            NotificationHistoryItem.objects.all().delete()
            SnoozedReminder.objects.all().delete()
            CompletedReminder.objects.all().delete()
            Occasion.objects.all().delete()
            Contact.objects.all().delete()

        for c in contacts_in:
            cid = c.get("id")
            if not cid or not c.get("name"):
                continue
            Contact.objects.update_or_create(
                id=cid,
                defaults={
                    "name": str(c["name"])[:120],
                    "phone": c.get("phone") or None,
                    "relationship": c.get("relationship", "friend"),
                    "relationship_detail": c.get("relationshipDetail") or None,
                    "photo_data_url": c.get("photoDataUrl") or None,
                    "notes": c.get("notes") or None,
                    "created_at": parse_datetime(c.get("createdAt", ""))
                    or timezone.now(),
                    "updated_at": parse_datetime(c.get("updatedAt", ""))
                    or timezone.now(),
                },
            )

        valid_contact_ids = set(Contact.objects.values_list("id", flat=True))
        for o in occasions_in:
            oid = o.get("id")
            cid = o.get("contactId")
            if not oid or not cid or cid not in valid_contact_ids:
                continue
            Occasion.objects.update_or_create(
                id=oid,
                defaults={
                    "contact_id": cid,
                    "type": o.get("type", "birthday"),
                    "label": str(o.get("label", "Birthday"))[:80],
                    "month": int(o.get("month", 1)),
                    "day": int(o.get("day", 1)),
                    "year": int(o["year"]) if o.get("year") else None,
                    "reminder_offsets": o.get("reminderOffsets") or None,
                    "created_at": parse_datetime(o.get("createdAt", ""))
                    or timezone.now(),
                    "updated_at": parse_datetime(o.get("updatedAt", ""))
                    or timezone.now(),
                },
            )

        valid_occ_ids = set(Occasion.objects.values_list("id", flat=True))
        for r in completed_in:
            rid = r.get("id")
            oid = r.get("occasionId")
            cid = r.get("contactId")
            if (
                not rid
                or oid not in valid_occ_ids
                or cid not in valid_contact_ids
            ):
                continue
            CompletedReminder.objects.get_or_create(
                id=rid,
                defaults={
                    "occasion_id": oid,
                    "contact_id": cid,
                    "occurrence_date": r.get("occurrenceDate", ""),
                    "offset_days": int(r.get("offsetDays", 0)),
                    "completed_at": parse_datetime(r.get("completedAt", ""))
                    or timezone.now(),
                },
            )

        for s in snoozed_in:
            sid = s.get("id")
            if not sid or not s.get("snoozedUntil"):
                continue
            SnoozedReminder.objects.update_or_create(
                id=sid,
                defaults={
                    "snoozed_until": parse_datetime(s["snoozedUntil"])
                    or timezone.now()
                },
            )

        for n in notifs_in:
            key = n.get("reminderKey")
            if not key:
                continue
            NotificationHistoryItem.objects.get_or_create(
                reminder_key=key,
                defaults={
                    "id": n.get("id") or make_id("notif"),
                    "occasion_id": n.get("occasionId", ""),
                    "contact_id": n.get("contactId", ""),
                    "title": str(n.get("title", ""))[:200],
                    "body": n.get("body", ""),
                    "triggered_at": parse_datetime(n.get("triggeredAt", ""))
                    or timezone.now(),
                    "read": bool(n.get("read", False)),
                    "channel": n.get("channel", "in-app"),
                },
            )

        if isinstance(rem_prefs_in, dict):
            prefs = ReminderPreference.get_solo()
            if isinstance(rem_prefs_in.get("defaultOffsets"), list):
                prefs.default_offsets = rem_prefs_in["defaultOffsets"]
            if isinstance(rem_prefs_in.get("customOffsets"), list):
                prefs.custom_offsets = rem_prefs_in["customOffsets"]
            if "browserNotificationsEnabled" in rem_prefs_in:
                prefs.browser_notifications_enabled = bool(
                    rem_prefs_in["browserNotificationsEnabled"]
                )
            if "inAppAlertsEnabled" in rem_prefs_in:
                prefs.in_app_alerts_enabled = bool(
                    rem_prefs_in["inAppAlertsEnabled"]
                )
            if "checkIntervalMinutes" in rem_prefs_in:
                prefs.check_interval_minutes = int(
                    rem_prefs_in["checkIntervalMinutes"]
                )
            prefs.save()

        if isinstance(ui_prefs_in, dict):
            ui = UIPreference.get_solo()
            if ui_prefs_in.get("theme") in ("light", "dark", "system"):
                ui.theme = ui_prefs_in["theme"]
            if "sidebarCollapsed" in ui_prefs_in:
                ui.sidebar_collapsed = bool(ui_prefs_in["sidebarCollapsed"])
            if ui_prefs_in.get("calendarView") in ("month", "year"):
                ui.calendar_view = ui_prefs_in["calendarView"]
            ui.save()

    return Response(build_bootstrap_payload())


@api_view(["POST"])
def clear_all(request):
    with transaction.atomic():
        NotificationHistoryItem.objects.all().delete()
        SnoozedReminder.objects.all().delete()
        CompletedReminder.objects.all().delete()
        Occasion.objects.all().delete()
        Contact.objects.all().delete()
        ReminderPreference.objects.all().delete()
        UIPreference.objects.all().delete()
    return Response(build_bootstrap_payload())

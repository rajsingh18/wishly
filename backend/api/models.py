from django.db import models
from django.utils import timezone


def default_offsets():
    return [30, 7, 3, 1, 0]


class Contact(models.Model):
    RELATIONSHIP_CHOICES = [
        ("family", "Family"),
        ("friend", "Friend"),
        ("partner", "Partner"),
        ("colleague", "Colleague"),
        ("other", "Other"),
    ]

    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=40, blank=True, null=True)
    relationship = models.CharField(
        max_length=20, choices=RELATIONSHIP_CHOICES, default="friend"
    )
    relationship_detail = models.CharField(max_length=100, blank=True, null=True)
    photo_data_url = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class Occasion(models.Model):
    OCCASION_TYPE_CHOICES = [
        ("birthday", "Birthday"),
        ("wedding_anniversary", "Wedding Anniversary"),
        ("relationship_anniversary", "Relationship Anniversary"),
        ("custom", "Custom"),
    ]

    id = models.CharField(primary_key=True, max_length=64)
    contact = models.ForeignKey(
        Contact, on_delete=models.CASCADE, related_name="occasions"
    )
    type = models.CharField(
        max_length=32, choices=OCCASION_TYPE_CHOICES, default="birthday"
    )
    label = models.CharField(max_length=80)
    month = models.PositiveSmallIntegerField()
    day = models.PositiveSmallIntegerField()
    year = models.PositiveSmallIntegerField(blank=True, null=True)
    reminder_offsets = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["month", "day"]

    def __str__(self):
        return f"{self.contact.name} - {self.label}"


class ReminderPreference(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    default_offsets = models.JSONField(default=default_offsets)
    custom_offsets = models.JSONField(default=list)
    browser_notifications_enabled = models.BooleanField(default=False)
    in_app_alerts_enabled = models.BooleanField(default=True)
    check_interval_minutes = models.PositiveIntegerField(default=15)

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(id=1)
        return obj


class CompletedReminder(models.Model):
    id = models.CharField(primary_key=True, max_length=160)
    occasion = models.ForeignKey(
        Occasion, on_delete=models.CASCADE, related_name="completed_reminders"
    )
    contact = models.ForeignKey(
        Contact, on_delete=models.CASCADE, related_name="completed_reminders"
    )
    occurrence_date = models.CharField(max_length=16)
    offset_days = models.PositiveSmallIntegerField()
    completed_at = models.DateTimeField(default=timezone.now)


class SnoozedReminder(models.Model):
    id = models.CharField(primary_key=True, max_length=160)
    snoozed_until = models.DateTimeField()


class NotificationHistoryItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    reminder_key = models.CharField(max_length=160, unique=True)
    occasion_id = models.CharField(max_length=64)
    contact_id = models.CharField(max_length=64)
    title = models.CharField(max_length=200)
    body = models.TextField()
    triggered_at = models.DateTimeField(default=timezone.now)
    read = models.BooleanField(default=False)
    channel = models.CharField(max_length=16, default="in-app")

    class Meta:
        ordering = ["-triggered_at"]


class UIPreference(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    theme = models.CharField(max_length=16, default="light")
    sidebar_collapsed = models.BooleanField(default=False)
    calendar_view = models.CharField(max_length=16, default="month")

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(id=1)
        return obj

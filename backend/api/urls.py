from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health, name="health"),
    path("bootstrap/", views.bootstrap, name="bootstrap"),
    path("contacts/", views.create_contact, name="create_contact"),
    path("contacts/<str:contact_id>/", views.contact_detail, name="contact_detail"),
    path("reminders/complete/", views.complete_reminder, name="complete_reminder"),
    path(
        "reminders/complete/<str:reminder_id>/",
        views.uncomplete_reminder,
        name="uncomplete_reminder",
    ),
    path("reminders/snooze/", views.snooze_reminder, name="snooze_reminder"),
    path(
        "preferences/reminders/",
        views.update_reminder_preferences,
        name="update_reminder_preferences",
    ),
    path(
        "preferences/ui/",
        views.update_ui_preferences,
        name="update_ui_preferences",
    ),
    path(
        "notifications/batch/",
        views.batch_notifications,
        name="batch_notifications",
    ),
    path(
        "notifications/<str:notif_id>/read/",
        views.mark_notification_read,
        name="mark_notification_read",
    ),
    path(
        "notifications/read-all/",
        views.mark_all_notifications_read,
        name="mark_all_notifications_read",
    ),
    path(
        "notifications/clear/",
        views.clear_notifications,
        name="clear_notifications",
    ),
    path("import/", views.import_data, name="import_data"),
    path("clear-all/", views.clear_all, name="clear_all"),
]

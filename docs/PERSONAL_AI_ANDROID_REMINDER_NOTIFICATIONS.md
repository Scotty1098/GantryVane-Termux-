# GANTRY Personal AI Android reminder notifications

## Scope

The Tasks & Reminders workspace can schedule device-local notifications in the installed Android application through Capacitor Local Notifications. Reminder records remain stored by the authenticated Personal AI API; Android notification scheduling is a device-side convenience and does not change server-side reminder delivery guarantees.

## User permission

- Notification permission is requested only after the user explicitly selects **Enable device notifications** in the Android Tasks & Reminders workspace.
- The app checks existing permission first and does not request notification access automatically at startup.
- If permission is denied or the native plugin is unavailable, reminder records remain saved and the UI reports that local delivery could not be enabled.
- The user's local opt-in preference is stored on that device.

## Scheduling and cancellation

- Future reminders with valid dates are scheduled as local Android notifications.
- Past or invalid dates are not scheduled.
- Completing, dismissing, or deleting a reminder cancels its pending notification.
- Deleting a task also cancels pending notifications for its linked reminders.

## Browser behavior

Browser/PWA reminder records continue to be saved through the API. Background notification delivery is not guaranteed in browsers and the UI must not claim otherwise.

## Release validation

The Android debug build is unsigned and intended for testing. A Google Play release requires a separately signed release bundle and verified signing credentials. No production deployment or database change is part of this feature.

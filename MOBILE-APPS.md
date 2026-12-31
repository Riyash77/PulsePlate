# Pulse Plate mobile apps

| App | Download | Source | Sign in with |
|---|---|---|---|
| Student | [PulsePlate-Student.apk](downloads/PulsePlate-Student.apk) | `student-portal/` (screens), `student-app/` (Android project) | College email or roll number |
| Driver | [PulsePlate-Driver.apk](downloads/PulsePlate-Driver.apk) | `driver-app/` | Driver ID or account |

Both need Android 8.0 or later and an internet connection. They use the hosted backend at
`https://pulseplate-backend.onrender.com`, so sign in with the hosted accounts, not the local test workbooks.

## Install

1. On the phone, open the download link above and choose **Download raw file**.
2. Open the APK and allow installs from your browser when Android asks.
3. The first sign-in can take up to a minute while the free Render server wakes up.

## Build

Install Node.js 22 or later, JDK 21 and the Android SDK, set `JAVA_HOME` and `ANDROID_HOME`, then run
`BUILD-APPS.bat`. The new APKs replace the ones in `downloads/`.

Before publishing an update, increase `versionCode` and `versionName` in the app's `android/app/build.gradle`.

To use another backend, change `VITE_API_URL` in `student-portal/.env.app` and `driver-app/.env.production`.

## Signing key

Release builds read `keystore.properties` and `pulseplate.p12` from `%USERPROFILE%\PulsePlateKeys`
(or the folder in `PULSEPLATE_KEYS`). Never commit these files. Keep a private backup: Android only accepts
an update signed with the same key, so losing it means users must uninstall and reinstall the app.

Without the key the build still runs, but it produces an unsigned APK that cannot be installed.

## Notifications

Alerts are saved by the backend and shown in the student app, and both apps update live while open.
Notifications while an app is closed need Firebase Cloud Messaging, which is not set up yet.

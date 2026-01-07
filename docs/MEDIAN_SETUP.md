# Median.co Wrapper Configuration Guide

This document explains how to configure your Median/GoNative wrapper for production.

## Package Name
```
co.median.android.dyykxlr
```

---

## A) Firebase Setup (REQUIRED)

Firebase is required for:
- OneSignal push notifications (uses FCM)
- AdMob analytics integration (optional but recommended)

### Steps:

1. **Create Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project or use existing
   - Add Android app with package name: `co.median.android.dyykxlr`

2. **Download google-services.json**
   - In Firebase Console → Project Settings → Your apps
   - Download `google-services.json` for Android

3. **Upload to Median Dashboard**
   - Go to [Median Dashboard](https://median.co/dashboard) → Your app
   - Navigate to: **Native Plugins → Push Notifications → OneSignal**
   - Upload `google-services.json` in the Firebase section

4. **Enable Cloud Messaging**
   - In Firebase Console → Project Settings → Cloud Messaging
   - Note your **Sender ID** (you'll need this for OneSignal)
   - Enable Cloud Messaging API if not already enabled

---

## B) OneSignal Setup (REQUIRED for Push)

### Steps:

1. **Create OneSignal App**
   - Go to [OneSignal Dashboard](https://app.onesignal.com/)
   - Create new app
   - Select "Android" platform

2. **Configure FCM**
   - In OneSignal → Settings → Platforms → Android
   - Enter your Firebase **Server Key** (from Firebase Console → Cloud Messaging)
   - Enter your Firebase **Sender ID**

3. **Get OneSignal App ID**
   - Copy your OneSignal App ID (format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

4. **Configure in Median Dashboard**
   - Median Dashboard → Native Plugins → Push Notifications
   - Select **OneSignal**
   - Enter your OneSignal App ID

### Important Notes:
- **TOO_MANY_REGISTRATIONS error**: Usually caused by emulator or repeated app installs. Test on a real device.
- The web code is designed to NOT spam registration calls - it attempts once per session with proper backoff.

---

## C) AdMob Setup (REQUIRED for Ads)

### Steps:

1. **Create AdMob Account**
   - Go to [AdMob Console](https://admob.google.com/)
   - Add a new Android app
   - Use package name: `co.median.android.dyykxlr`

2. **Create Ad Units**
   - Create a **Banner** ad unit
   - Create an **Interstitial** ad unit
   - Note down the Ad Unit IDs

3. **Get App ID**
   - Note your AdMob App ID (format: `ca-app-pub-XXXXXXXXXXXXXXXX~NNNNNNNNNN`)

4. **Configure in Median Dashboard**
   - Median Dashboard → Native Plugins → AdMob
   - Enter your **AdMob App ID**
   - Enter **Banner Ad Unit ID**
   - Enter **Interstitial Ad Unit ID**
   - Enable **Test Mode** for debug builds

### Test Ads:
For debug builds, Median should automatically use test ads when Test Mode is enabled.

Google's official test ad unit IDs:
- Banner: `ca-app-pub-3940256099942544/6300978111`
- Interstitial: `ca-app-pub-3940256099942544/1033173712`

### Important Notes:
- **Code 3 / HTTP 403 errors**: Usually means:
  - Play Services outdated on device (update Google Play Services)
  - Ad unit not properly linked to app
  - AdMob App ID mismatch
- The web code has rate limiting - won't spam ad requests if they fail

---

## D) Remove Facebook SDK (Not Used)

Facebook SDK logs errors because it's not configured. Since you're not using Facebook:

1. **In Median Dashboard**
   - Navigate to: Native Plugins
   - Find **Facebook SDK** or **Facebook Login**
   - **Disable** or **Remove** it

This will stop the `A valid Facebook app id must be set` errors.

---

## E) Build Variants

### Debug Build:
- Uses test ad unit IDs (if Test Mode enabled in Median)
- More verbose logging
- AdMob uses test devices

### Release Build:
- Uses real ad unit IDs
- Minimal logging
- Real ads served

Median handles this automatically based on build type when configured correctly.

---

## F) Logcat Expectations

### Clean logs should show:
```
[Notifications] OneSignal registration successful
[AdMob] AdMob service ready { bridgeAvailable: true }
```

### Expected (non-error) noise:
- `FA debug logging hints` - Firebase Analytics debug messages
- `Install Referrer not available` - Only matters for install attribution
- `READ_PHONE_STATE not granted` - Optional permission
- `BLUETOOTH_CONNECT missing` - Only needed for Bluetooth features
- `Skipped frames` - Normal during animations

### Errors that indicate problems:
- `Default FirebaseApp failed to initialize` → google-services.json not uploaded/invalid
- `please call setAppId(appId)` → OneSignal App ID not set in Median dashboard
- `TOO_MANY_REGISTRATIONS` → Emulator issue or app reinstalled too many times
- `AdmobPlugin ... code 3` → AdMob not configured or Play Services outdated

---

## G) Checklist

- [ ] Firebase project created with package `co.median.android.dyykxlr`
- [ ] `google-services.json` downloaded and uploaded to Median
- [ ] OneSignal app created and FCM configured
- [ ] OneSignal App ID entered in Median dashboard
- [ ] AdMob app created with package `co.median.android.dyykxlr`
- [ ] AdMob App ID entered in Median dashboard
- [ ] Banner and Interstitial ad unit IDs entered
- [ ] Test Mode enabled for debug builds
- [ ] Facebook SDK disabled in Median dashboard
- [ ] Tested on real device with updated Play Services

---

## H) Testing

1. **Build debug APK** from Median
2. **Install on real device** (not emulator)
3. **Check logcat** for:
   - OneSignal registration success
   - AdMob initialization success
4. **Trigger an interstitial** (e.g., after mining boost)
5. **Verify push notifications** by sending test from OneSignal dashboard

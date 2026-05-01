# Median (GoNative) Push Notifications & Performance Setup

This document covers the COMPLETE configuration for push notifications and performance optimization in the Eco App Android wrapper.

## Overview

- **App Package**: `co.median.android.dyykxlr`
- **Web App URL**: `https://eco-app.lovable.app/`
- **Push Provider**: OneSignal (configured in Median Dashboard)
- **Native Wrapper**: Median (GoNative)

---

## A. OneSignal Configuration (Median Dashboard)

> **CRITICAL**: The OneSignal App ID is set in Median Dashboard, NOT in web code.
> The web code only triggers registration via `median.onesignal.register()`.

### 1. In OneSignal Dashboard (onesignal.com)
1. Create/select your OneSignal App
2. Go to **Settings → Platforms → Google Android (FCM)**
3. Add your Firebase Server Key (from Firebase Console → Project Settings → Cloud Messaging)
4. Copy your **OneSignal App ID** (e.g., `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

### 2. In Median Dashboard (median.co)
1. Go to your app → **Native Plugins → Push Notifications**
2. Enable **OneSignal**
3. Paste your **OneSignal App ID**
4. Ensure "Auto-register" is **enabled**
5. Save and rebuild the app

### 3. Firebase Configuration
1. In Firebase Console, create/select your project
2. Go to **Project Settings → Cloud Messaging**
3. Enable Cloud Messaging API (V1) if not already enabled
4. Copy the **Server Key** to OneSignal
5. Download `google-services.json` and upload to Median Dashboard

---

## B. Common Issues & Fixes

### Issue: "appContext set, but please call setAppId(appId)"
**Cause**: Median's native SDK isn't receiving the App ID correctly.  
**Fix**: 
- Verify OneSignal App ID is entered in Median Dashboard
- Rebuild the native app after changing settings
- The web code does NOT set the App ID - Median handles this natively

### Issue: "TOO_MANY_REGISTRATIONS" FCM Error
**Cause**: Repeated token requests from:
- Multiple registration calls on every page load
- No caching of registration state
- Emulator/Appetize environment issues

**Web-side fix (implemented)**:
- Single source of truth in `src/services/oneSignalCore.ts`
- Registration happens ONCE per session in `main.tsx`
- 24-hour cooldown after 3 failed attempts
- Cached player ID prevents re-registration

**Native-side fix (Median Dashboard)**:
- Ensure only ONE push provider is enabled (OneSignal OR Firebase, not both)
- Disable any legacy FCM configuration if using OneSignal

### Issue: Notifications only arrive when app is open
**Cause**: This is a NATIVE configuration issue, not web code.  
**Fix**:
1. Ensure Median has correct Firebase `google-services.json`
2. Enable background execution for push in Median settings
3. Test on PHYSICAL DEVICE (emulators have push limitations)
4. Verify OneSignal shows device as "Subscribed" in dashboard

### Issue: Facebook SDK init errors
**Cause**: Facebook SDK is bundled but not configured.  
**Fix**: In Median Dashboard:
- Go to **Native Plugins → Facebook**
- Either configure with valid App ID, or DISABLE Facebook entirely
- Rebuild the app

### Issue: "Skipped XX frames"
**Cause**: Heavy work on main thread during:
- WebView initialization (native)
- Complex JS execution
- Large image loading

**Web-side optimizations (implemented)**:
- Early loading screen before React
- Deferred OneSignal init using requestIdleCallback
- Lazy-loaded routes and components
- 3-second delay on AdMob banner loading

---

## C. Web-Side Architecture (What We Control)

### File Structure
```
src/
├── services/
│   ├── oneSignalCore.ts        # SINGLE source of truth for OneSignal
│   ├── notificationService.ts  # High-level notification API
│   └── pushService.ts          # Server-side push scheduling
├── hooks/
│   └── useOneSignal.ts         # React hook for components
└── main.tsx                    # Early registration trigger
```

### Initialization Flow
1. **main.tsx** (before React) → Triggers `median.onesignal.register()` ONCE
2. **oneSignalCore.ts** → Manages state, caching, and deduplication
3. **useOneSignal.ts** → Links user ID for targeted push (deferred 3s)
4. **notificationService.ts** → App-level notification API

### Key Features
- ✅ Single registration point (no duplicates)
- ✅ Session-level deduplication via sessionStorage
- ✅ 24-hour cooldown after 3 failed attempts
- ✅ Emulator detection with console warnings
- ✅ Player ID caching in localStorage
- ✅ External user ID linking (for targeted push)
- ✅ Verbose logging for debugging

---

## D. Server-Side Push (Background Notifications)

For notifications that work when the app is closed:

### Edge Functions
- `send-push-notification` - Immediate push via OneSignal REST API
- `schedule-mining-reminder` - Scheduled push for session end reminders

### Required Secrets
Add these in Lovable Settings → Secrets:
- `ONESIGNAL_APP_ID` - Your OneSignal App ID
- `ONESIGNAL_REST_API_KEY` - From OneSignal Dashboard → Settings → Keys & IDs

### Usage
```typescript
import { pushService } from '@/services/pushService';

// Schedule mining end reminder
await pushService.scheduleMiningEndReminder(sessionEndTime);

// Send immediate notification
await pushService.sendImmediateNotification(
  'Mining Complete!',
  'Start a new session to keep earning.'
);
```

---

## E. Performance Optimizations

### Implemented
1. **Instant loading screen** - Shows before React loads
2. **Lazy route loading** - Only loads current page chunk
3. **Deferred initialization** - OneSignal, ads load after render
4. **requestIdleCallback** - Non-critical work runs during idle
5. **Query caching** - 1-minute stale time, 5-minute cache

### Startup Timeline
```
0ms   - HTML parsed, CSS loading screen shown
50ms  - main.tsx runs, OneSignal triggered (non-blocking)
100ms - React starts loading
300ms - App.tsx renders with skeleton
500ms - Data fetches begin
```

---

## F. Testing Checklist

### Before Testing
- [ ] App rebuilt after Median Dashboard changes
- [ ] Using PHYSICAL Android device (not emulator)
- [ ] OneSignal App ID set in Median Dashboard
- [ ] Firebase Server Key added to OneSignal
- [ ] `google-services.json` uploaded to Median
- [ ] ONESIGNAL_APP_ID secret configured in Lovable
- [ ] ONESIGNAL_REST_API_KEY secret configured in Lovable

### Test 1: Registration
1. Fresh install the app
2. Check console for `[OneSignal] Registration confirmed`
3. Verify device appears in OneSignal Dashboard → Audience

### Test 2: Foreground Push
1. With app open, send test push from OneSignal Dashboard
2. Notification should appear

### Test 3: Background Push
1. Minimize app (don't kill it)
2. Send test push from OneSignal Dashboard
3. Should receive system notification

### Test 4: Killed App Push
1. Force close the app completely
2. Send test push from OneSignal Dashboard
3. Should receive system notification
4. This tests native SDK (not web code)

### Test 5: Scheduled Server Push
1. Start a mining session
2. Wait for session to end
3. Should receive "Keep mining ECOIN" notification
4. Even if app is closed

---

## G. Debugging Commands

### Reset Push State (in browser console)
```javascript
// Clear all OneSignal web-side state
localStorage.removeItem('onesignal_v2_init');
localStorage.removeItem('onesignal_v2_player_id');
localStorage.removeItem('onesignal_v2_last_attempt');
localStorage.removeItem('onesignal_v2_retry_count');
sessionStorage.removeItem('onesignal_early_init_v2');
```

### Check Registration Status
```javascript
// In Median app console
median.onesignal.onesignalInfo(info => console.log(info));
```

### Force Re-registration
```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

---

## H. What Web Code CANNOT Fix

These require native changes in Median Dashboard:

| Issue | Fix Location |
|-------|-------------|
| "setAppId not called" | Median Dashboard → OneSignal App ID |
| Facebook SDK errors | Median Dashboard → Disable Facebook |
| Native splash screen | Median Dashboard → Splash config |
| WebView hardware acceleration | Median default settings |
| App permissions | AndroidManifest via Median |
| Google Play Services version | User's device |

---

## I. Summary

| Issue | Root Cause | Fixed Where |
|-------|-----------|-------------|
| Push only on app open | Native config | Median Dashboard |
| Repeated FCM requests | Web code spam | ✅ oneSignalCore.ts |
| No player ID | App ID not set | Median Dashboard |
| Facebook errors | SDK not configured | Median Dashboard |
| Skipped frames | Native + Web | Partial (web optimized) |
| Background push | Native FCM/APNs | Median + OneSignal |

---

## J. Edge Functions Reference

### `send-push-notification`
```typescript
// Body parameters
{
  user_id?: string,       // Target by Supabase user ID
  player_ids?: string[],  // Target by OneSignal player IDs
  include_all?: boolean,  // Send to all subscribers
  title: string,
  message: string,
  data?: object           // Custom data payload
}
```

### `schedule-mining-reminder`
```typescript
// Body parameters
{
  user_id: string,
  reminder_type: 'mining_end' | 'streak_risk' | 'daily_reminder',
  delay_minutes?: number,
  streak_days?: number    // For streak_risk type
}
```

## iOS Permission Strings (Median Dashboard → Permissions → iOS Descriptions)

Apple **requires** specific, example-rich purpose strings. Empty values cause automatic rejection under Guideline 5.1.1(ii). Set ALL three exactly as below.

**iosLocationUsageDescription** (NSLocationWhenInUseUsageDescription):

> Eco App uses your location only while you are actively using the Green Journey or Green Actions features. For example, when you tap Start Journey, the app tracks your GPS route to confirm whether you walked or took public transport, which determines your EcoPoints reward. Location is never stored on our servers or shared with third parties.

**iosCameraUsageDescription** (NSCameraUsageDescription):

> Eco App uses your camera to photograph trees you plant as part of the Tree Planting feature. Your photo and GPS coordinates verify the planting location and unlock your EcoPoints reward. Photos are used only for green action verification.

**iosMicrophoneUsageDescription** (NSMicrophoneUsageDescription):

> Eco App may access the microphone if you record a video of your tree planting to provide additional verification of your green action.

After setting, rebuild the iOS app in Median and resubmit to App Store Connect.

## iOS App Tracking Transparency (Median Dashboard → Permissions → iOS Tracking)

Apple requires ATT consent before AdMob can serve personalised ads on iOS. Without this, iOS CPM drops 60–80% and AdMob may flag the app.

- **iOSATTUserTrackingDescription**:

  > Eco App uses your device identifier to show you relevant advertisements during your daily earning sessions. This helps fund the EcoPoints rewards you earn for green actions. You can change this preference at any time in Settings.

- **iOSRequestATTConsentOnLoad**: `true`

Rebuild iOS in Median and resubmit after changing.

## Splash Screen Background (Median Dashboard → Splash Screen)

App theme is pure black (#000000). Splash must match to avoid a jarring white flash on launch.

Set on **both iOS and Android**:
- `backgroundColor`: `#000000`
- `backgroundColorDark`: `#000000`

Rebuild after changing.

## Android Appearance (Median Dashboard → Appearance)

Native Android chrome must match the pure black web theme to avoid white flashes during transitions.

| Setting | Value |
|---|---|
| `androidBackgroundColor` | `#000000` |
| `androidBackgroundColorDark` | `#000000` |
| `androidStatusBarBackgroundColor` | `#000000` |
| `androidStatusBarBackgroundColorDark` | `#000000` |
| `androidTabBarBackgroundColor` | `#000000` |
| `androidTabBarBackgroundColorDark` | `#000000` |
| `androidSystemNavBarColor` | `#000000` |
| `androidSystemNavBarColorDark` | `#000000` |
| `androidAccentColor` | `#00cc44` |
| `androidAccentColorDark` | `#00cc44` |
| `androidPullToRefreshColor` | `#00cc44` |

Rebuild after changing.

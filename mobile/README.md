# ECO App (native)

Expo SDK 58 / React Native app for iOS and Android. It ships under the package
name and bundle ID of the earlier wrapped web app (`co.median.android.dyykxlr`,
`co.median.ios.dyykxlr`) so it updates the existing store listings.

It uses the existing Supabase project. What the app calls:

| For | Backend |
| --- | --- |
| Daily earn | `start_session`, `end_session` (Edge Functions), `mining_sessions`, `user_mining_status` |
| Streak | `streak_status_simple`, `streak_checkin_activity`, `mining_checkins` |
| Trees | `submit_planting`, `submit_planting_followup`, `planting_records`, storage bucket `tree-plantings` |
| Wallet | `eco_balances`, `eco_ledger` |
| Circle | `get_circle_today`, `join_circle_by_code` (falls back to `award-referral-boost`) |
| Leaderboard, ad freeze | `get_leaderboard_live`, `ad_freeze_status`, `grant_ad_streak_freeze` |

The last row, and `join_circle_by_code`, come from
`supabase/migrations/20270102120000_live_leaderboard_and_ad_freeze.sql`. Until
that file is applied the app leaves the leaderboard and the ad offer out and
nothing else changes. Changes that need sign-off are in `supabase-proposed/`.

## Where things are

- `src/app` screens (Expo Router): Home, Impact, Community, Wallet tabs; Daily earn; Prove (camera + GPS); tree detail; About ECOIN; Settings; sign-in, setup, welcome.
- `src/state` the Daily earn store (one copy for every screen) and the streak rules.
- `src/lib` pure rules with no React in them: `trees.ts` (tree states), `ledger.ts` (wallet rows), `countries.ts`, `errors.ts`, `format.ts`. Native SDKs (ads, push) sit behind `ads.tsx` and `push.ts`, with `.web` stand-ins.
- `src/components` the seedling and dial, the streak week, shared UI.

## Checks

```bash
npm run check        # types, lint and unit tests (tests/logic.test.ts)
```

Screens without a phone or an account: the app is exported for the web with
the native SDKs stubbed, and every screen is photographed in headless Chrome
against canned backend answers.

```bash
npx expo export --platform web --output-dir preview/dist
cd preview && npm install && node shoot.mjs     # writes preview/shots/*.png
```

SQL checks for the migrations are in `supabase/tests` at the repository root.
Emulator and simulator flows are in `e2e/` and run in GitHub Actions on every
push to `expo-rebuild`.

## Ads, policy-safe

- Starting a Daily earn session needs no ad.
- A rewarded ad earns one streak freeze a day (an in-app item), never ECOIN.
- Interstitials show at natural breaks (after collecting or a submission), at most every 3 minutes; an app-open ad after a minute away.
- Banners at the foot of Home, Impact, Community, Wallet and Daily earn.
- Ads start only after the consent and tracking prompts have been answered.

## Sign-in methods

Email and password is always on: it is how every existing ECO account signs in.
These turn on per build with EAS environment variables, once enabled in
Supabase (Authentication > Providers) with `ecoapp://auth-callback` in the
redirect allow list:

| Variable | Needs in Supabase | Note |
| --- | --- | --- |
| `EXPO_PUBLIC_AUTH_APPLE=1` | Apple provider, bundle ID `co.median.ios.dyykxlr` as client ID | Required on iOS if Google is on (App Review 4.8) |
| `EXPO_PUBLIC_AUTH_GOOGLE=1` | Google provider | |
| `EXPO_PUBLIC_AUTH_PHONE=1` | SMS provider (Twilio) | |

Forgot password is handled in the app: a 6-digit code by email, then a new password.

## iOS notes

- Tracking prompt (ATT) shows before ads start; ads work either way.
- Joining a friend's circle with a code gives no ECOIN on any platform. The inviter gets a streak freeze; on iOS the app does not present that as a reward for inviting (App Review 3.1.5(v) bars crypto apps from paying currency for referrals).
- Sending to App Store Connect needs an App Store Connect API key in EAS, and `ascAppId` in eas.json.

## Run it

```bash
npm install
npx expo start            # needs a development build: AdMob and OneSignal are native
npx eas-cli@latest build --profile development --platform android
```

## Access needed (no passwords are ever shared)

| Account | How to give access |
| --- | --- |
| Expo | Create an account at expo.dev, then run `eas login` yourself, or create an access token (Account settings > Access tokens) for builds |
| Google Play Console | Create a Google Cloud service account, give it access in Play Console (Users and permissions), and upload its JSON key to EAS for `eas submit` |
| App Store Connect | Create an App Store Connect API key (Users and Access > Integrations), and add the .p8 key, key ID and issuer ID to EAS |
| AdMob | Share the app IDs and ad unit IDs (not secret) |

## Release

Builds run in GitHub Actions from the `expo-rebuild` branch, each started by a
one-line control file in `release/`:

| File | Starts |
| --- | --- |
| `release/android-version-code` | a Play bundle with that version code (`android-release.yml`) |
| `release/ios-build-number` | a signed App Store build uploaded to TestFlight (`ios-appstore.yml`) |
| `release/ios-app-version` | nothing by itself: the version the iOS build carries, which must match the App Store record it will be attached to |
| `release/ios-submit` | `status <build>` or `submit <build>` against App Store Connect (`ios-release-submit.yml`) |
| `release/backend-probe` | a read-only check that the app and the live backend agree (`backend-probe.yml`) |

Store text: `store/listing.md`, `store/whats-new.md`.

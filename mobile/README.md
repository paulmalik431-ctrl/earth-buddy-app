# ECO App (native rebuild)

Expo SDK 58 / React Native app that replaces the Lovable web app wrapped by
Median. It ships under the same package name (`co.median.android.dyykxlr`) so
it updates the existing Google Play listing instead of creating a new one.

It uses the existing Supabase project unchanged: `start_session` /
`end_session` for Daily earn, `submit_planting` for tree proof, `eco_balances`
and `eco_ledger` for the wallet, `get_leaderboard_top` and `referrals` for
Community. Proposed backend additions are in `supabase-proposed/` (not applied).

## Screens

Sign in (phone, email or Google) · Profile setup with invite code · Home · Daily earn · Prove (camera + GPS) ·
Action status · Wallet · Market (coming next) · Community · Settings (support, privacy, sign out, delete account).

## Ads, policy-safe

- Starting a Daily earn session needs no ad.
- Rewarded ads unlock cosmetic badges only, never ECOIN.
- Interstitials show at natural breaks (after a submission), at most every 3 min.
- Banners on Home and Daily earn.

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

Forgot password opens the web app's reset page (`EXPO_PUBLIC_WEB_URL`, default https://earth-buddy-app.lovable.app).

## iOS notes

- Tracking prompt (ATT) shows before ads start; ads work either way.
- Referral bonuses are hidden on iOS: App Review 3.1.5(v) bars crypto rewards for getting others to download.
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

## Release (needs the account owner)

1. `npx eas-cli@latest login` then `npx eas-cli@latest init` (creates EAS_PROJECT_ID).
2. Set the AdMob IDs and Supabase anon key as EAS environment variables.
3. Upload the existing Play upload key to EAS (`eas credentials`) so the build is
   signed like the current app. Without it Play rejects the update.
4. Set the Android version code above the live build's (Play Console → App bundle explorer):
   `npx eas-cli@latest build:version:set --platform android`. EAS starts at 1 otherwise and Play rejects it.
5. `npx eas-cli@latest build --profile production --platform android`
6. `npx eas-cli@latest submit --profile production --platform android`
   (goes to the internal track as a draft).
7. Update the Play "Financial features" declaration and Data safety form.

import type { ExpoConfig } from 'expo/config';

// AdMob app IDs come from the environment (EAS secrets) in release builds.
// The fallbacks are Google's public test app IDs, so development builds never
// serve live ads.
const ADMOB_ANDROID_APP_ID =
  process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713';
const ADMOB_IOS_APP_ID =
  process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511';

// Optional sign-in methods. Turn each on only after it is enabled in the
// Supabase dashboard (Authentication > Providers); see README.
const APPLE_SIGN_IN = process.env.EXPO_PUBLIC_AUTH_APPLE === '1';

const TRACKING_TEXT =
  'ECO shows ads to keep the app free. Allowing tracking lets ads be more relevant to you; ECO works the same either way.';

const config: ExpoConfig = {
  name: 'ECO App',
  slug: 'eco-app',
  version: process.env.APP_VERSION ?? '3.1.0',
  orientation: 'portrait',
  icon: './assets/images/app-icon.png',
  scheme: 'ecoapp',
  userInterfaceStyle: 'dark',
  backgroundColor: '#010a1c',
  ios: {
    // Must stay identical to the bundle ID of the existing app so the
    // rebuild ships as an update, not a new app.
    bundleIdentifier: 'co.median.ios.dyykxlr',
    supportsTablet: false,
    usesAppleSignIn: APPLE_SIGN_IN,
    infoPlist: {
      // ECO uses only standard HTTPS encryption.
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    // Must stay identical to the package name of the live Google Play app
    // so the rebuild ships as an update and keeps its listing.
    package: 'co.median.android.dyykxlr',
    // Live Play app is at version code 91 (Median build, 4 Jun 2026); local/CI builds start above it.
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 100),
    // Not used by the app; libraries add them and Play review questions them.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.ACCESS_BACKGROUND_LOCATION',
    ],
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-foreground.png',
      backgroundColor: '#FFFFFF',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    './plugins/withIosReleaseTweaks',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#010a1c',
        image: './assets/images/eco-mark.png',
        imageWidth: 120,
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission:
          'ECO uses the camera to photograph the trees you plant, as proof that they were planted.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'ECO records where each tree is planted, so your follow-up photo can be matched to the same spot.',
        locationAlwaysAndWhenInUsePermission:
          'ECO records where each tree is planted, so your follow-up photo can be matched to the same spot. ECO only uses your location while you are taking a tree photo.',
        isIosBackgroundLocationEnabled: false,
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: ADMOB_ANDROID_APP_ID,
        iosAppId: ADMOB_IOS_APP_ID,
        delayAppMeasurementInit: true,
        userTrackingUsageDescription: TRACKING_TEXT,
        // Google's own SKAdNetwork ID; add the IDs of any mediation partners.
        skAdNetworkItems: ['cstr6suwn9.skadnetwork'],
      },
    ],
    ['expo-tracking-transparency', { userTrackingPermission: TRACKING_TEXT }],
    ...(APPLE_SIGN_IN ? ['expo-apple-authentication'] : []),
    ['onesignal-expo-plugin', { mode: process.env.ONESIGNAL_MODE ?? 'development' }],
    // Reminders scheduled on the phone (session end, come back tomorrow).
    [
      'expo-notifications',
      { icon: './assets/images/notification-icon.png', color: '#32a83e', defaultChannel: 'daily-earn' },
    ],
    './plugins/withoutExpoFcmService',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    oneSignalAppId: '2fd18d81-0b4b-4839-ae9d-9bae7a23ce0b',
    eas: { projectId: process.env.EAS_PROJECT_ID },
  },
};

export default config;

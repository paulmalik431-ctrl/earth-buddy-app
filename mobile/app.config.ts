import type { ExpoConfig } from 'expo/config';

// AdMob app IDs come from the environment (EAS secrets) in release builds.
// The fallbacks are Google's public test app IDs, so development builds never
// serve live ads.
const ADMOB_ANDROID_APP_ID =
  process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713';
const ADMOB_IOS_APP_ID =
  process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511';

const config: ExpoConfig = {
  name: 'ECO App',
  slug: 'eco-app',
  version: '3.0.0',
  orientation: 'portrait',
  icon: './assets/images/eco-mark.png',
  scheme: 'ecoapp',
  userInterfaceStyle: 'dark',
  backgroundColor: '#010a1c',
  ios: {
    // Must stay identical to the bundle ID of the existing app so the
    // rebuild ships as an update, not a new app.
    bundleIdentifier: 'co.median.ios.dyykxlr',
    supportsTablet: false,
  },
  android: {
    // Must stay identical to the package name of the live Google Play app
    // so the rebuild ships as an update and keeps its listing.
    package: 'co.median.android.dyykxlr',
    adaptiveIcon: {
      foregroundImage: './assets/images/eco-mark.png',
      backgroundColor: '#010a1c',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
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
          'ECO uses the camera to photograph the trees you plant and the waste you collect, as proof for your payout.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'ECO records where each tree is planted so a reviewer can verify it and you can be paid.',
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: ADMOB_ANDROID_APP_ID,
        iosAppId: ADMOB_IOS_APP_ID,
      },
    ],
    ['onesignal-expo-plugin', { mode: process.env.ONESIGNAL_MODE ?? 'development' }],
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

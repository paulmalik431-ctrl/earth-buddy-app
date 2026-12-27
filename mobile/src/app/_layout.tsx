import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { ErrorBoundaryProps, Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import mobileAds, { AdsConsent, TestDeviceIds } from 'react-native-google-mobile-ads';
import { markAdsReady } from '@/lib/ads';
import { OneSignal } from 'react-native-onesignal';
import { linkPushUser, unlinkPushUser } from '@/lib/push';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Shown instead of a blank screen if any screen crashes.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useI18n();
  return (
    <View style={{ flex: 1, backgroundColor: colors.navy, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '800' }}>{t('error.title')}</Text>
      <Text style={{ color: colors.muted, fontSize: 15 }}>{t('error.body')}</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ height: 52, borderRadius: 999, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 16 }}>{t('common.tryAgain')}</Text>
      </Pressable>
      {__DEV__ ? <Text style={{ color: colors.danger, fontSize: 12 }}>{error.message}</Text> : null}
    </View>
  );
}

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === 'sign-in';
    // The reset-password link signs the user in on its own screen.
    if (segments[0] === 'reset' || segments[0] === 'auth-callback') return;
    if (!session && !inAuth) router.replace('/sign-in');
    else if (session && inAuth) router.replace('/');
  }, [session, loading, segments, router]);

  // Link this device to the signed-in user for push, and unlink on sign-out.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const uid = session?.user.id;
    if (uid) linkPushUser(uid);
    else unlinkPushUser();
  }, [session?.user.id]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.navy } }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="reset" />
      <Stack.Screen name="auth-callback" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="earn" />
      <Stack.Screen name="prove" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="action/[id]" />
      <Stack.Screen name="setup" options={{ gestureEnabled: false }} />
      <Stack.Screen name="settings" />
      <Stack.Screen name="impact" />
      <Stack.Screen name="ecoin" />
      <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    IBMPlexMono_500Medium,
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const appId = Constants.expoConfig?.extra?.oneSignalAppId as string | undefined;
    if (appId) OneSignal.initialize(appId);
    // iOS asks for tracking permission before ads load; either answer works.
    // Google's consent form (shown only where the law requires it, such as the
    // EEA and UK) runs before any ad request; ads start only if allowed.
    const startAds = () =>
      AdsConsent.gatherConsent()
        .catch(() => null)
        .then((info) =>
          info === null || info.canRequestAds
            ? mobileAds()
                // Emulators only ever get test ads (no invalid traffic in automated tests).
                .setRequestConfiguration({ testDeviceIdentifiers: [TestDeviceIds.EMULATOR] })
                .catch(() => undefined)
                .then(() => mobileAds().initialize())
                .then(markAdsReady)
            : undefined,
        )
        .catch(() => undefined);
    if (Platform.OS === 'ios') requestTrackingPermissionsAsync().finally(startAds);
    else startAds();
  }, []);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <I18nProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Gate />
      </AuthProvider>
    </I18nProvider>
  );
}

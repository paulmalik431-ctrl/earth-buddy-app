import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import mobileAds from 'react-native-google-mobile-ads';
import { OneSignal } from 'react-native-onesignal';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { colors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === 'sign-in';
    if (!session && !inAuth) router.replace('/sign-in');
    else if (session && inAuth) router.replace('/');
  }, [session, loading, segments, router]);

  // Link this device to the signed-in user for push, and unlink on sign-out.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const uid = session?.user.id;
    if (uid) {
      // The native SDK sets OneSignal's external_id to the Supabase user id,
      // which the existing push functions already target.
      OneSignal.login(uid);
    } else {
      OneSignal.logout();
    }
  }, [session?.user.id]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.navy } }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="earn" />
      <Stack.Screen name="prove" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="action/[id]" />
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
    mobileAds().initialize().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Gate />
    </AuthProvider>
  );
}

import { Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import { ErrorBoundaryProps, Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { startAds } from '@/lib/ads';
import { initPush, linkPushUser, unlinkPushUser } from '@/lib/push';
import { onReminderOpened } from '@/lib/reminders';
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

function Gate({ fontsLoaded }: { fontsLoaded: boolean }) {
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
    const uid = session?.user.id;
    if (uid) linkPushUser(uid);
    else unlinkPushUser();
  }, [session?.user.id]);

  // The splash screen stays up until the fonts are in and we know whether
  // someone is signed in, so the first thing on screen is the right screen.
  const ready = fontsLoaded && !loading;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  // A tapped reminder opens the screen it is about (Daily earn, Community, the camera).
  const signedIn = !!session;
  useEffect(() => {
    if (!ready || !signedIn) return;
    return onReminderOpened((path) => router.push(path as never));
  }, [ready, signedIn, router]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.navy }} />;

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
      <Stack.Screen name="ecoin" />
      <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
  });

  useEffect(() => {
    initPush();
    startAds();
  }, []);

  return (
    <I18nProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Gate fontsLoaded={fontsLoaded} />
      </AuthProvider>
    </I18nProvider>
  );
}

import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Button, Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { functionErrorMessage, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://e-coin.live/privacy-policy';
const SUPPORT_EMAIL = 'info@e-coin.live';

export default function Settings() {
  const router = useRouter();
  const { session } = useAuth();
  const { profile } = useProfile();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'ECO member';
  const contact = session?.user.phone ? `+${session.user.phone}` : session?.user.email ?? '';

  const signOut = async () => {
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
  };

  // Google Play requires apps with accounts to let people delete them in the app.
  const deleteAccount = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.functions.invoke('delete-account');
    if (err) {
      setError(await functionErrorMessage(err));
      setBusy(false);
      return;
    }
    await supabase.auth.signOut();
    setBusy(false);
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title" style={{ flex: 1 }}>Settings</T>
      </View>

      <Card style={{ padding: 16, gap: 4 }}>
        <T v="label" style={{ fontSize: 17 }}>{name}</T>
        <T v="caption">{contact}</T>
        {profile?.country ? <T v="caption">{profile.country}</T> : null}
      </Card>

      <View>
        <SectionHeader title="Help" />
        <Card>
          <Row title="Contact support" subtitle={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
          <Row title="Privacy policy" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <Row title="Notifications" subtitle="Manage in your phone’s settings" onPress={() => Linking.openSettings()} last />
        </Card>
      </View>

      <Button kind="outline" label="Sign out" onPress={signOut} disabled={busy} />

      <Card style={{ padding: 16, gap: 10 }}>
        <T v="label" style={{ color: colors.danger }}>Delete account</T>
        <T v="caption" style={{ fontSize: 13 }}>
          This permanently deletes your account, your ECOIN balance and your history. It cannot be undone.
        </T>
        {error ? <T v="caption" style={{ color: colors.danger }}>{error}</T> : null}
        {confirming ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button kind="outline" label="Keep account" onPress={() => setConfirming(false)} disabled={busy} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Delete forever" onPress={deleteAccount} loading={busy} accessibilityLabel="Delete my account forever" />
            </View>
          </View>
        ) : (
          <Button kind="text" label="Delete my account" onPress={() => setConfirming(true)} />
        )}
      </Card>

      <T v="caption" style={{ textAlign: 'center' }}>ECO App {Constants.expoConfig?.version ?? ''}</T>
    </Screen>
  );
}

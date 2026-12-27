import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/lib/theme';

// Opened from the link in the password-reset email (ecoapp://reset?code=…).
export default function Reset() {
  const { t } = useI18n();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      router.replace('/sign-in');
      return;
    }
    supabase.auth
      .exchangeCodeForSession(String(code))
      .then(({ error: err }) => (err ? setError(t('auth.resetLinkExpired')) : setReady(true)))
      .catch(() => setError(t('auth.resetLinkExpired')));
  }, [code, router, t]);

  const save = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(err.message);
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
        <T v="title">{t('auth.subResetCode')}</T>
        {ready ? (
          <View style={{ gap: 12 }}>
            <TextInput
              accessibilityLabel={t('auth.passwordNew')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordNew')}
              placeholderTextColor={colors.lineStrong}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              style={styles.input}
            />
            <Button label={t('auth.savePassword')} onPress={save} loading={busy} disabled={password.length < 8} />
          </View>
        ) : null}
        {error ? (
          <>
            <T v="caption" style={{ color: colors.danger }}>{error}</T>
            <Button kind="outline" label={t('auth.backToSignIn')} onPress={() => router.replace('/sign-in')} />
          </>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.raised,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 16,
  },
});

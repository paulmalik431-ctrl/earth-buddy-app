import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CountryPicker } from '@/components/CountryPicker';
import { Field } from '@/components/Field';
import { Button, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { countryCode } from '@/lib/countries';
import { useI18n } from '@/lib/i18n';
import { joinByCode, useInviteCodes } from '@/lib/invites';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

// First sign-in: name and country (shown on the leaderboard), plus an optional
// invite code. The country starts as the phone's own region, wherever that is.
export default function Setup() {
  const router = useRouter();
  const { t } = useI18n();
  const userId = useUserId();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [country, setCountry] = useState<string | null>(() => countryCode(getLocales()[0]?.regionCode));
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codesOn = useInviteCodes();

  const valid = first.trim().length > 0 && last.trim().length > 0 && !!country;

  const save = async () => {
    if (!userId || !valid) return;
    setBusy(true);
    setError(null);
    try {
      const f = first.trim();
      const l = last.trim();
      const { error: err } = await supabase
        .from('profiles')
        .update({ first_name: f, last_name: l, full_name: `${f} ${l}`, country, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (err) throw err;

      // An invite code is optional and never blocks finishing setup. A wrong
      // code can be entered again later on the Community tab.
      if (codesOn && invite.trim()) await joinByCode(invite, userId).catch(() => undefined);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('setup.saveFail'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.navy }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <T v="title">{t('setup.title')}</T>
          <T v="body" style={{ color: colors.muted }}>{t('setup.body')}</T>
          <Field label={t('setup.first')} value={first} onChangeText={setFirst} autoComplete="given-name" textContentType="givenName" />
          <Field label={t('setup.last')} value={last} onChangeText={setLast} autoComplete="family-name" textContentType="familyName" />
          <CountryPicker label={t('setup.country')} value={country} onChange={setCountry} />
          {codesOn ? (
            <Field label={t('setup.invite')} value={invite} onChangeText={setInvite} autoCapitalize="characters" autoCorrect={false} />
          ) : null}
          {error ? <T v="caption" style={{ color: colors.danger }}>{error}</T> : null}
          <Button label={t('common.continue')} onPress={save} loading={busy} disabled={!valid} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

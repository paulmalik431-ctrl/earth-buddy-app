import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field } from '@/components/Field';
import { Button, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { REFERRAL_REWARDS } from '@/lib/platformRules';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

// First sign-in: name and country (used on the leaderboard), plus an optional
// invite code. Same fields the old app's profile-completion step required.
export default function Setup() {
  const router = useRouter();
  const { t } = useI18n();
  const userId = useUserId();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [country, setCountry] = useState('Kenya');
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = first.trim().length > 0 && last.trim().length > 0 && country.trim().length > 1;

  const save = async () => {
    if (!userId || !valid) return;
    setBusy(true);
    setError(null);
    try {
      const f = first.trim();
      const l = last.trim();
      const { error: err } = await supabase
        .from('profiles')
        .update({ first_name: f, last_name: l, full_name: `${f} ${l}`, country: country.trim(), updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (err) throw err;

      const code = invite.trim();
      if (code && REFERRAL_REWARDS) {
        const { data: inviter } = await supabase.from('profiles').select('id').eq('referral_code', code).maybeSingle();
        if (inviter && inviter.id !== userId) {
          await supabase.functions
            .invoke('award-referral-boost', { body: { inviter_id: inviter.id, invitee_id: userId, action: 'record_signup' } })
            .catch(() => undefined);
        }
      }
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
          <Field label={t('setup.country')} value={country} onChangeText={setCountry} autoComplete="country" textContentType="countryName" />
          {REFERRAL_REWARDS ? (
            <Field label={t('setup.invite')} value={invite} onChangeText={setInvite} autoCapitalize="characters" autoCorrect={false} />
          ) : null}
          {error ? <T v="caption" style={{ color: colors.danger }}>{error}</T> : null}
          <Button label={t('common.continue')} onPress={save} loading={busy} disabled={!valid} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

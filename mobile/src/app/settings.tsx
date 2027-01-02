import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } from 'react-native-google-mobile-ads';
import { Icon } from '@/components/icons';
import { Button, Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { LANGUAGES, useI18n } from '@/lib/i18n';
import { functionErrorMessage, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://www.ecotechnologiesgroup.com/privacy-policy/';
const SUPPORT_EMAIL = 'info@ecotechnologiesgroup.com';

export default function Settings() {
  const router = useRouter();
  const { session } = useAuth();
  const { profile } = useProfile();
  const { t, lang, setLang } = useI18n();
  const [rtlNote, setRtlNote] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Users in regions with a consent message (EEA, UK, Switzerland) must be able to change their ad choices.
  const [privacyChoices, setPrivacyChoices] = useState(false);

  useEffect(() => {
    let alive = true;
    AdsConsent.getConsentInfo()
      .then((info) => {
        if (alive) setPrivacyChoices(info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || t('community.member');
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
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title" style={{ flex: 1 }}>{t('settings.title')}</T>
      </View>

      <Card style={{ padding: 16, gap: 4 }}>
        <T v="label" style={{ fontSize: 17 }}>{name}</T>
        <T v="caption">{contact}</T>
        {profile?.country ? <T v="caption">{profile.country}</T> : null}
      </Card>

      <View>
        <SectionHeader title={t('settings.language')} />
        <Card style={{ padding: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LANGUAGES.map((l) => {
            const on = l.code === lang;
            return (
              <Pressable
                key={l.code}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={async () => {
                  const { needsRestart } = await setLang(l.code);
                  setRtlNote(needsRestart);
                }}
                style={{
                  paddingHorizontal: 14,
                  minHeight: 40,
                  justifyContent: 'center',
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: on ? colors.lime : colors.line,
                  backgroundColor: on ? colors.raisedDeep : 'transparent',
                }}
              >
                <T v="label" style={{ fontSize: 14, color: on ? colors.lime : colors.ink }}>{l.name}</T>
              </Pressable>
            );
          })}
        </Card>
        {rtlNote ? <T v="caption" style={{ marginTop: 8, color: colors.warning }}>{t('settings.rtlRestart')}</T> : null}
      </View>

      <View>
        <SectionHeader title={t('settings.help')} />
        <Card>
          <Row title={t('settings.support')} subtitle={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
          <Row title={t('ecoin.open')} onPress={() => router.push('/ecoin')} />
          <Row title={t('settings.privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
          {privacyChoices ? (
            <Row title={t('settings.adChoices')} onPress={() => AdsConsent.showPrivacyOptionsForm().catch(() => {})} />
          ) : null}
          <Row title={t('settings.notifications')} subtitle={t('settings.notificationsSub')} onPress={() => Linking.openSettings()} last />
        </Card>
      </View>

      <Button kind="outline" label={t('settings.signOut')} onPress={signOut} disabled={busy} />

      <Card style={{ padding: 16, gap: 10 }}>
        <T v="label" style={{ color: colors.danger }}>{t('settings.deleteTitle')}</T>
        <T v="caption" style={{ fontSize: 13 }}>{t('settings.deleteBody')}</T>
        {error ? <T v="caption" style={{ color: colors.danger }}>{error}</T> : null}
        {confirming ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button kind="outline" label={t('settings.keep')} onPress={() => setConfirming(false)} disabled={busy} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={t('settings.deleteForever')} onPress={deleteAccount} loading={busy} accessibilityLabel={t('settings.deleteForever')} />
            </View>
          </View>
        ) : (
          <Button kind="text" label={t('settings.deleteMine')} onPress={() => setConfirming(true)} />
        )}
      </Card>

      <T v="caption" style={{ textAlign: 'center' }}>ECO App {Constants.expoConfig?.version ?? ''}</T>
    </Screen>
  );
}

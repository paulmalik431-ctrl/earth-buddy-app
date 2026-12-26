import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/lib/theme';

WebBrowser.maybeCompleteAuthSession();

// Email and password is how every existing ECO account signs in, and it works
// with the backend as configured today. Other methods are switched on per
// build once enabled in Supabase (see README).
const AUTH_GOOGLE = process.env.EXPO_PUBLIC_AUTH_GOOGLE === '1';
const AUTH_APPLE = process.env.EXPO_PUBLIC_AUTH_APPLE === '1';
const AUTH_PHONE = process.env.EXPO_PUBLIC_AUTH_PHONE === '1';
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://app.ecotechnologiesgroup.com';

type Mode = 'signIn' | 'signUp' | 'phone' | 'phoneCode' | 'checkEmail';

export default function SignIn() {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appleReady, setAppleReady] = useState(false);

  useEffect(() => {
    if (AUTH_APPLE && Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then(setAppleReady).catch(() => setAppleReady(false));
    }
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('auth.genericError');
      setError(/invalid login/i.test(msg) ? t('auth.wrongPassword') : msg);
    } finally {
      setBusy(false);
    }
  };

  const signIn = () =>
    run(async () => {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw err;
    });

  const signUp = () =>
    run(async () => {
      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
      if (err) throw err;
      // With email confirmation on, there is no session until the link is opened.
      if (!data.session) setMode('checkEmail');
    });

  const e164 = () => {
    const digits = phone.replace(/\D/g, '').replace(/^0/, '');
    return digits.startsWith('254') ? `+${digits}` : `+254${digits}`;
  };

  const sendPhoneCode = () =>
    run(async () => {
      const { error: err } = await supabase.auth.signInWithOtp({ phone: e164() });
      if (err) throw err;
      setCode('');
      setMode('phoneCode');
    });

  const verifyPhone = () =>
    run(async () => {
      const { error: err } = await supabase.auth.verifyOtp({ phone: e164(), token: code.trim(), type: 'sms' });
      if (err) throw err;
    });

  const google = () =>
    run(async () => {
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (err || !data?.url) throw err ?? new Error('Could not open Google sign-in');
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return;
      const authCode = new URL(res.url).searchParams.get('code');
      if (!authCode) throw new Error('Google sign-in was cancelled');
      const { error: exErr } = await supabase.auth.exchangeCodeForSession(authCode);
      if (exErr) throw exErr;
    });

  const apple = () =>
    run(async () => {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      try {
        const cred = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
          nonce: hashedNonce,
        });
        if (!cred.identityToken) throw new Error('Apple did not return a sign-in token');
        const { error: err } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: cred.identityToken,
          nonce: rawNonce,
        });
        if (err) throw err;
      } catch (e) {
        if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return;
        throw e;
      }
    });

  const forgot = () => Linking.openURL(`${WEB_URL}/forgot-password`);

  const emailOk = /.+@.+\..+/.test(email.trim());
  const subtitle =
    mode === 'signUp'
      ? t('auth.subSignUp')
      : mode === 'phoneCode'
        ? t('auth.subCode')
        : mode === 'checkEmail'
          ? t('auth.subCheck')
          : t('auth.subSignIn');

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            <Image source={require('@/assets/images/eco-mark.png')} style={{ width: 72, height: 72 }} accessibilityLabel="ECO" />
            <T v="title" style={{ fontSize: 28 }}>ECO App</T>
            <T v="caption" style={{ fontSize: 15 }}>{subtitle}</T>
          </View>

          <View style={{ gap: 12 }}>
            {(mode === 'signIn' || mode === 'signUp') && (
              <>
                <TextInput
                  accessibilityLabel={t('auth.email')}
                  testID="email-input"
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('auth.email')}
                  placeholderTextColor={colors.lineStrong}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  style={styles.input}
                />
                <TextInput
                  accessibilityLabel={t('auth.password')}
                  testID="password-input"
                  value={password}
                  onChangeText={setPassword}
                  placeholder={mode === 'signUp' ? t('auth.passwordNew') : t('auth.password')}
                  placeholderTextColor={colors.lineStrong}
                  secureTextEntry
                  autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                  textContentType={mode === 'signUp' ? 'newPassword' : 'password'}
                  style={styles.input}
                />
                {mode === 'signIn' ? (
                  <>
                    <Button testID="sign-in-button" label={t('auth.signIn')} onPress={signIn} loading={busy} disabled={!emailOk || password.length < 6} />
                    <Pressable accessibilityRole="link" onPress={forgot} hitSlop={8}>
                      <T v="caption" style={{ textAlign: 'center', color: colors.lime }}>{t('auth.forgot')}</T>
                    </Pressable>
                    <Button kind="outline" label={t('auth.createAccount')} onPress={() => setMode('signUp')} disabled={busy} />
                  </>
                ) : (
                  <>
                    <Button label={t('auth.createAccountBtn')} onPress={signUp} loading={busy} disabled={!emailOk || password.length < 8} />
                    <Button kind="text" label={t('auth.haveAccount')} onPress={() => setMode('signIn')} disabled={busy} />
                  </>
                )}
              </>
            )}

            {mode === 'checkEmail' && (
              <>
                <T v="body" style={{ color: colors.muted, textAlign: 'center' }}>
                  {t('auth.checkBody', { email: email.trim() })}
                </T>
                <Button label={t('auth.backToSignIn')} onPress={() => setMode('signIn')} />
              </>
            )}

            {mode === 'phone' && (
              <>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={[styles.input, { justifyContent: 'center', paddingHorizontal: 12 }]}>
                    <T v="mono" style={{ fontSize: 15 }}>+254</T>
                  </View>
                  <TextInput
                    accessibilityLabel={t('auth.phone')}
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="7XX XXX XXX"
                    placeholderTextColor={colors.lineStrong}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>
                <Button label={t('auth.sendCode')} onPress={sendPhoneCode} loading={busy} disabled={phone.replace(/\D/g, '').length < 9} />
                <Button kind="text" label={t('auth.useEmail')} onPress={() => setMode('signIn')} />
              </>
            )}

            {mode === 'phoneCode' && (
              <>
                <TextInput
                  accessibilityLabel={t('auth.code')}
                  value={code}
                  onChangeText={setCode}
                  placeholder="123456"
                  placeholderTextColor={colors.lineStrong}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  maxLength={6}
                  style={[styles.input, { textAlign: 'center', letterSpacing: 8, fontSize: 20 }]}
                />
                <Button label={t('auth.verify')} onPress={verifyPhone} loading={busy} disabled={code.trim().length < 6} />
                <Button kind="text" label={t('auth.differentNumber')} onPress={() => setMode('phone')} />
              </>
            )}

            {error ? <T v="caption" style={{ color: colors.danger, textAlign: 'center' }}>{error}</T> : null}

            {(mode === 'signIn' || mode === 'signUp') && (AUTH_GOOGLE || appleReady || AUTH_PHONE) && (
              <>
                <View style={styles.divider}>
                  <View style={styles.rule} />
                  <T v="caption">{t('common.or')}</T>
                  <View style={styles.rule} />
                </View>
                {appleReady && (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
                    cornerRadius={999}
                    style={{ height: 52 }}
                    onPress={apple}
                  />
                )}
                {AUTH_GOOGLE && <Button kind="outline" label={t('auth.google')} onPress={google} disabled={busy} />}
                {AUTH_PHONE && <Button kind="outline" label={t('auth.phoneBtn')} onPress={() => setMode('phone')} disabled={busy} />}
              </>
            )}
          </View>

          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${WEB_URL}/privacy-policy`)}>
            <T v="caption" style={{ textAlign: 'center', marginTop: 24 }}>
              {t('auth.terms')}
            </T>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  top: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 10 },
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
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  rule: { flex: 1, height: 1, backgroundColor: colors.line },
});

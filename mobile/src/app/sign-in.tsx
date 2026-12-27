import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { getLocales } from 'expo-localization';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { dialCodeFor } from '@/lib/dialCodes';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/lib/theme';

WebBrowser.maybeCompleteAuthSession();

// Email and password is how every existing ECO account signs in, and it works
// with the backend as configured today. Other methods are switched on per
// build once enabled in Supabase (see README).
// Google on iOS would also require Sign in with Apple (App Store guideline 4.8),
// so iOS offers phone and email until Apple sign-in is set up.
const AUTH_GOOGLE = process.env.EXPO_PUBLIC_AUTH_GOOGLE === '1' && (Platform.OS !== 'ios' || process.env.EXPO_PUBLIC_AUTH_APPLE === '1');
const AUTH_APPLE = process.env.EXPO_PUBLIC_AUTH_APPLE === '1';
const AUTH_PHONE = process.env.EXPO_PUBLIC_AUTH_PHONE === '1';
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://app.ecotechnologiesgroup.com';

type Mode = 'signIn' | 'signUp' | 'phone' | 'phoneCode' | 'checkEmail' | 'forgot' | 'resetCode';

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
  const [dial, setDial] = useState(() => dialCodeFor(getLocales()[0]?.regionCode));
  const [newPassword, setNewPassword] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [keyboardUp, setKeyboardUp] = useState(false);
  const scroll = useRef<ScrollViewInstance | null>(null);

  // Keep the field being typed in above the keyboard on every phone.
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => {
      setKeyboardUp(true);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (AUTH_APPLE && Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then(setAppleReady).catch(() => setAppleReady(false));
    }
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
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
    const code = dial.replace(/\D/g, '');
    const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
    return digits.startsWith(code) && digits.length > 9 ? `+${digits}` : `+${code}${digits}`;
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

  // Account recovery inside the app: a 6-digit code by email, then a new password.
  const sendReset = () =>
    run(async () => {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: Linking.createURL('reset'),
      });
      if (err) throw err;
      setCode('');
      setNewPassword('');
      setMode('resetCode');
    });

  const confirmReset = () =>
    run(async () => {
      const { error: err } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
      if (err) throw err;
      const { error: upErr } = await supabase.auth.updateUser({ password: newPassword });
      if (upErr) throw upErr;
    });

  const emailOk = /.+@.+\..+/.test(email.trim());
  const subtitle =
    mode === 'signUp'
      ? t('auth.subSignUp')
      : mode === 'phoneCode'
        ? t('auth.subCode')
        : mode === 'checkEmail'
          ? t('auth.subCheck')
          : mode === 'forgot'
            ? t('auth.subForgot')
            : mode === 'resetCode'
              ? t('auth.subResetCode')
              : t('auth.subSignIn');

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={[styles.top, keyboardUp && styles.topSmall]}>
            {!keyboardUp && <Image source={require('@/assets/images/eco-mark.png')} style={{ width: 72, height: 72 }} accessibilityLabel="ECO" />}
            <T v="title" style={{ fontSize: keyboardUp ? 22 : 28 }}>ECO App</T>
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
                    <Pressable accessibilityRole="link" testID="forgot-link" onPress={() => { setError(null); setMode('forgot'); }} hitSlop={8}>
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
                  <TextInput
                    accessibilityLabel={t('auth.countryCode')}
                    value={dial}
                    onChangeText={(v) => setDial(`+${v.replace(/\D/g, '').slice(0, 4)}`)}
                    keyboardType="phone-pad"
                    style={[styles.input, { width: 84, textAlign: 'center' }]}
                  />
                  <TextInput
                    accessibilityLabel={t('auth.phone')}
                    value={phone}
                    onChangeText={setPhone}
                    placeholder={t('auth.phonePlaceholder')}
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

            {mode === 'forgot' && (
              <>
                <TextInput
                  accessibilityLabel={t('auth.email')}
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
                <Button label={t('auth.sendResetCode')} onPress={sendReset} loading={busy} disabled={!emailOk} />
                <Button kind="text" label={t('auth.backToSignIn')} onPress={() => setMode('signIn')} disabled={busy} />
              </>
            )}

            {mode === 'resetCode' && (
              <>
                <T v="caption" style={{ textAlign: 'center' }}>{t('auth.resetSent', { email: email.trim() })}</T>
                <TextInput
                  accessibilityLabel={t('auth.code')}
                  value={code}
                  onChangeText={setCode}
                  placeholder="123456"
                  placeholderTextColor={colors.lineStrong}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  style={[styles.input, { textAlign: 'center', letterSpacing: 8, fontSize: 20 }]}
                />
                <TextInput
                  accessibilityLabel={t('auth.passwordNew')}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t('auth.passwordNew')}
                  placeholderTextColor={colors.lineStrong}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  style={styles.input}
                />
                <Button label={t('auth.savePassword')} onPress={confirmReset} loading={busy} disabled={code.trim().length < 6 || newPassword.length < 8} />
                <Button kind="text" label={t('auth.resendCode')} onPress={sendReset} disabled={busy} />
              </>
            )}

            {info ? <T v="caption" style={{ color: colors.success, textAlign: 'center' }}>{info}</T> : null}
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
                {AUTH_GOOGLE && <Button kind="outline" testID="google-button" label={t('auth.google')} onPress={google} disabled={busy} />}
                {AUTH_PHONE && <Button kind="outline" testID="phone-button" label={t('auth.phoneBtn')} onPress={() => setMode('phone')} disabled={busy} />}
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
  topSmall: { flex: 0, minHeight: 0, paddingTop: 16, paddingBottom: 16 },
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

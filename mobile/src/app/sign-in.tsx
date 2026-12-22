import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/lib/theme';

WebBrowser.maybeCompleteAuthSession();

type Step = 'phone' | 'phoneCode' | 'email' | 'emailCode';

export default function SignIn() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const e164 = () => {
    const digits = phone.replace(/\D/g, '').replace(/^0/, '');
    return digits.startsWith('254') ? `+${digits}` : `+254${digits}`;
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendPhoneCode = () =>
    run(async () => {
      const { error: err } = await supabase.auth.signInWithOtp({ phone: e164() });
      if (err) throw err;
      setCode('');
      setStep('phoneCode');
    });

  const sendEmailCode = () =>
    run(async () => {
      const { error: err } = await supabase.auth.signInWithOtp({ email: email.trim() });
      if (err) throw err;
      setCode('');
      setStep('emailCode');
    });

  const verify = () =>
    run(async () => {
      const { error: err } =
        step === 'phoneCode'
          ? await supabase.auth.verifyOtp({ phone: e164(), token: code.trim(), type: 'sms' })
          : await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
      if (err) throw err;
      // The root layout sends signed-in users to Home.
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

  const codeStep = step === 'phoneCode' || step === 'emailCode';

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.top}>
          <Image source={require('@/assets/images/eco-mark.png')} style={{ width: 72, height: 72 }} accessibilityLabel="ECO" />
          <T v="title" style={{ fontSize: 28 }}>ECO App</T>
          <T v="caption" style={{ fontSize: 15 }}>{codeStep ? 'Enter the 6-digit code we sent you' : 'Sign in to continue'}</T>
        </View>

        <View style={{ gap: 12 }}>
          {step === 'phone' && (
            <>
              <T v="label" style={{ color: colors.muted, fontSize: 13 }} nativeID="phoneLabel">Phone number</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={[styles.input, { justifyContent: 'center', paddingHorizontal: 12 }]}>
                  <T v="mono" style={{ fontSize: 15 }}>+254</T>
                </View>
                <TextInput
                  accessibilityLabelledBy="phoneLabel"
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="7XX XXX XXX"
                  placeholderTextColor={colors.lineStrong}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  style={[styles.input, { flex: 1 }]}
                />
              </View>
              <Button label="Send code" onPress={sendPhoneCode} loading={busy} disabled={phone.replace(/\D/g, '').length < 9} />
            </>
          )}

          {step === 'email' && (
            <>
              <T v="label" style={{ color: colors.muted, fontSize: 13 }} nativeID="emailLabel">Email</T>
              <TextInput
                accessibilityLabelledBy="emailLabel"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.lineStrong}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                style={styles.input}
              />
              <Button label="Send code" onPress={sendEmailCode} loading={busy} disabled={!email.includes('@')} />
            </>
          )}

          {codeStep && (
            <>
              <TextInput
                accessibilityLabel="Verification code"
                value={code}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor={colors.lineStrong}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                style={[styles.input, { textAlign: 'center', letterSpacing: 8, fontSize: 20 }]}
              />
              <Button label="Verify" onPress={verify} loading={busy} disabled={code.trim().length < 6} />
              <Button kind="text" label="Use a different number or email" onPress={() => setStep('phone')} />
            </>
          )}

          {error ? <T v="caption" style={{ color: colors.danger, textAlign: 'center' }}>{error}</T> : null}

          {!codeStep && (
            <>
              <View style={styles.divider}>
                <View style={styles.rule} />
                <T v="caption">or</T>
                <View style={styles.rule} />
              </View>
              <Button kind="outline" label="Continue with Google" onPress={google} disabled={busy} />
              {step === 'phone' ? (
                <Button kind="outline" label="Continue with email" onPress={() => setStep('email')} disabled={busy} />
              ) : (
                <Button kind="outline" label="Continue with phone number" onPress={() => setStep('phone')} disabled={busy} />
              )}
            </>
          )}
        </View>

        <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.ecotechnologiesgroup.com')}>
          <T v="caption" style={{ textAlign: 'center', marginTop: 24 }}>
            By continuing you agree to ECO’s Terms and Privacy Policy.
          </T>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy, paddingHorizontal: 24, paddingBottom: 24 },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.raised,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: fonts.mono,
    fontSize: 15,
  },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  rule: { flex: 1, height: 1, backgroundColor: colors.line },
});

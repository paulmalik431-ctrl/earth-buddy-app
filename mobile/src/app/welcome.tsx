import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DialFace } from '@/components/EarnDial';
import { Icon } from '@/components/icons';
import { Seedling } from '@/components/Seedling';
import { Button, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { welcomeKey } from '@/lib/onboarding';
import { requestPushPermission } from '@/lib/push';
import { colors } from '@/lib/theme';

const Corner = ({ style }: { style: object }) => <View style={[styles.corner, style]} />;

// Three cards shown once per account after profile setup: what you do every
// day, what earns the most, and the one permission that makes it work. The
// last card asks for notifications at the moment their value is clear.
export default function Welcome() {
  const router = useRouter();
  const userId = useUserId();
  const { t } = useI18n();
  const [step, setStep] = useState(0);

  const cards: { art: ReactNode; title: string; body: string }[] = [
    { art: <DialFace size={230} share={0.58} stage={7} />, title: t('welcome.h1'), body: t('welcome.p1') },
    {
      art: (
        <View style={styles.viewfinder}>
          <Corner style={{ top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 18 }} />
          <Corner style={{ top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 18 }} />
          <Corner style={{ bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 18 }} />
          <Corner style={{ bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 18 }} />
          <Seedling stage={5} size={170} />
          <View style={styles.pin}>
            <Icon.Pin size={14} />
            <T v="caption" style={{ fontSize: 12, color: colors.ink }}>{t('welcome.pin')}</T>
          </View>
        </View>
      ),
      title: t('welcome.h2'),
      body: t('welcome.p2'),
    },
    {
      art: (
        <View style={{ alignItems: 'center' }}>
          <View style={styles.notice}>
            <View style={styles.noticeIcon}>
              <Icon.Bell size={16} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="label" style={{ fontSize: 13 }}>{t('notify.endTitle')}</T>
              <T v="caption" style={{ fontSize: 12 }} numberOfLines={2}>{t('notify.endBody')}</T>
            </View>
          </View>
          <Seedling stage={12} size={190} />
        </View>
      ),
      title: t('welcome.h3'),
      body: t('welcome.p3'),
    },
  ];
  const card = cards[step];
  const last = step === cards.length - 1;

  const finish = async (askPush: boolean) => {
    if (userId) await AsyncStorage.setItem(welcomeKey(userId), '1').catch(() => undefined);
    if (askPush) await requestPushPermission();
    router.replace('/');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.navy, padding: 24 }}>
      <View style={styles.stage}>{card.art}</View>
      <View style={{ gap: 12, minHeight: 168 }}>
        <T v="display">{card.title}</T>
        <T v="body" style={{ color: colors.muted, fontSize: 17, lineHeight: 25 }}>{card.body}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginVertical: 20 }} accessibilityLabel={`${step + 1} / ${cards.length}`}>
        {cards.map((c, i) => (
          <View key={c.title} style={{ width: i === step ? 26 : 8, height: 8, borderRadius: 999, backgroundColor: i === step ? colors.lime : colors.line }} />
        ))}
      </View>
      {last ? (
        <View style={{ gap: 6 }}>
          <Button label={t('welcome.allow')} onPress={() => finish(true)} />
          <Button kind="text" label={t('welcome.skip')} onPress={() => finish(false)} />
        </View>
      ) : (
        <Button label={t('welcome.next')} onPress={() => setStep(step + 1)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  viewfinder: { width: 232, height: 232, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 42, height: 42, borderColor: colors.lime },
  pin: {
    position: 'absolute',
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.raised,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 30,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: 290,
    backgroundColor: colors.raised,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  noticeIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
});

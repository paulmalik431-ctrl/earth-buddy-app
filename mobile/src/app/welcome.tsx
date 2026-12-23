import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { OneSignal } from 'react-native-onesignal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/icons';
import { Button, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { welcomeKey } from '@/lib/onboarding';
import { colors } from '@/lib/theme';

// Three cards shown once per account after profile setup. The last one asks
// for notification permission at the moment its value is clear.
export default function Welcome() {
  const router = useRouter();
  const userId = useUserId();
  const { t } = useI18n();
  const [step, setStep] = useState(0);

  const cards = [
    { icon: <Icon.Clock size={40} color={colors.lime} />, title: t('welcome.t1'), body: t('welcome.b1') },
    { icon: <Icon.Sprout size={40} color={colors.lime} />, title: t('welcome.t2'), body: t('welcome.b2') },
    { icon: <Icon.Flame size={40} />, title: t('welcome.t3'), body: t('welcome.b3') },
  ];
  const card = cards[step];
  const last = step === cards.length - 1;

  const finish = async (askPush: boolean) => {
    if (userId) await AsyncStorage.setItem(welcomeKey(userId), '1').catch(() => undefined);
    if (askPush && Platform.OS !== 'web') await OneSignal.Notifications.requestPermission(true).catch(() => false);
    router.replace('/');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.navy, padding: 24 }}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 24,
            backgroundColor: colors.raised,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {card.icon}
        </View>
        <T v="title">{card.title}</T>
        <T v="body" style={{ color: colors.muted, fontSize: 17 }}>{card.body}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 20 }}>
        {cards.map((c, i) => (
          <View
            key={c.title}
            style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 999, backgroundColor: i === step ? colors.lime : colors.line }}
          />
        ))}
      </View>
      {last ? (
        <View style={{ gap: 10 }}>
          <Button label={t('welcome.allow')} onPress={() => finish(true)} />
          <Button kind="text" label={t('welcome.skip')} onPress={() => finish(false)} />
        </View>
      ) : (
        <Button label={t('welcome.next')} onPress={() => setStep(step + 1)} />
      )}
    </SafeAreaView>
  );
}

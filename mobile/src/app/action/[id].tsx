import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Button, Card, Screen, StatusPill, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import type { Planting } from '@/hooks/useWallet';
import { ecoin, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

type Step = { label: string; when?: string | null; done: boolean };

export default function ActionDetail() {
  const router = useRouter();
  const { t } = useI18n();
  const userId = useUserId();
  const { id, submitted } = useLocalSearchParams<{ id: string; submitted?: string }>();
  const [p, setP] = useState<Planting | null>(null);
  const [followupOpen, setFollowupOpen] = useState(false);

  useEffect(() => {
    if (!userId || !id) return;
    supabase
      .from('planting_records')
      .select('id, status, ecoin_awarded, planted_at, created_at, followup_due_at, followup_submitted_at, rejection_reason')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        const row = (data as Planting | null) ?? null;
        setP(row);
        setFollowupOpen(
          !!row &&
            !row.followup_submitted_at &&
            !!row.followup_due_at &&
            new Date(row.followup_due_at).getTime() - Date.now() < 2 * 86400_000,
        );
      });
  }, [id, userId]);

  if (!p) {
    return (
      <Screen>
        <T v="caption">{t('common.loading')}</T>
      </Screen>
    );
  }

  const verified = p.status === 'verified';
  const rejected = p.status === 'rejected';
  const steps: Step[] = [
    { label: t('action.stepReceived'), when: p.created_at, done: true },
    { label: t('action.stepReviewed'), when: verified || rejected ? 'Done' : null, done: verified || rejected },
    { label: t('action.stepFollowup'), when: p.followup_submitted_at ?? p.followup_due_at, done: !!p.followup_submitted_at },
  ];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title" style={{ flex: 1 }}>{submitted ? t('status.submitted') : t('action.tree')}</T>
        <StatusPill status={verified ? 'Verified' : rejected ? 'Rejected' : 'Pending'} />
      </View>

      <Card style={{ padding: 20, gap: 6, alignItems: 'center' }}>
        <Icon.Sprout size={36} color={colors.lime} />
        <T v="monoLarge">{ecoin(p.ecoin_awarded)}</T>
        <T v="caption">{t('action.forTree')}</T>
      </Card>

      <Card style={{ padding: 16, gap: 14 }}>
        {steps.map((s) => (
          <View key={s.label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: s.done ? colors.lime : colors.line,
              }}
            >
              {s.done ? <Icon.Check size={14} color={colors.navy} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <T v="label">{s.label}</T>
              {s.when ? <T v="caption">{s.when === 'Done' ? t('action.done') : shortDate(s.when)}</T> : null}
            </View>
          </View>
        ))}
      </Card>

      {rejected && p.rejection_reason ? (
        <Card style={{ padding: 16 }}>
          <T v="label" style={{ color: colors.danger }}>{t('action.whyRejected')}</T>
          <T v="caption" style={{ fontSize: 13 }}>{p.rejection_reason}</T>
        </Card>
      ) : null}

      {followupOpen ? (
        <Button label={t('action.takeFollowup')} onPress={() => router.push({ pathname: '/prove', params: { followup: p.id } })} />
      ) : null}
      <Button kind="outline" label={t('action.backHome')} onPress={() => router.replace('/')} />
    </Screen>
  );
}

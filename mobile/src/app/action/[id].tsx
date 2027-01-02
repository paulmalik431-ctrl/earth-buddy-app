import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/icons';
import { Seedling } from '@/components/Seedling';
import { Button, Card, Header, Screen, Skeleton, StatusPill, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';

import { ecoin, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';
import { loadTrees } from '@/lib/treeData';
import { treeStage, treeState, type Planting } from '@/lib/trees';

type Step = { label: string; when?: string | null; done: boolean };

export default function ActionDetail() {
  const router = useRouter();
  const { t, cur } = useI18n();
  const userId = useUserId();
  const { id, submitted } = useLocalSearchParams<{ id: string; submitted?: string }>();
  const [p, setP] = useState<Planting | null>(null);
  const [now, setNow] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId || !id) return;
    let alive = true;
    loadTrees(userId).then(({ rows }) => {
      if (!alive) return;
      setP(rows.find((row) => row.id === id) ?? null);
      setLoaded(true);
      setNow(Date.now());
    });
    return () => {
      alive = false;
    };
  }, [id, userId, attempt]);

  if (!p) {
    return (
      <Screen>
        <Header title={t('action.tree')} />
        {loaded ? (
          // The tree could not be read (no connection, or it is not this account's).
          <>
            <T v="body" style={{ color: colors.muted }}>{t('auth.network')}</T>
            <Button
              label={t('common.tryAgain')}
              onPress={() => {
                setLoaded(false);
                setAttempt((n) => n + 1);
              }}
            />
            <Button kind="outline" label={t('action.backHome')} onPress={() => router.replace('/')} />
          </>
        ) : (
          <>
            <Skeleton width="100%" height={220} style={{ borderRadius: 28 }} />
            <Skeleton width="100%" height={150} style={{ borderRadius: 20 }} />
          </>
        )}
      </Screen>
    );
  }

  const state = treeState(p, now);
  const verified = state === 'verified';
  const rejected = state === 'rejected';
  // A tree has two moments: the photo when it is planted, and the follow-up
  // photo at the same spot 30 days later, which confirms it.
  const steps: Step[] = [
    { label: t('action.stepReceived'), when: p.created_at, done: true },
    verified
      ? { label: t('action.stepReviewed'), when: p.followup_submitted_at, done: true }
      : { label: t('action.stepFollowup'), when: p.followup_due_at, done: false },
  ];

  return (
    <Screen>
      <Header
        title={submitted ? t('status.submitted') : t('action.tree')}
        right={<StatusPill status={verified ? 'Verified' : rejected ? 'Rejected' : 'Pending'} />}
      />

      <Card tone="forest" style={{ padding: 20, alignItems: 'center' }}>
        <Seedling stage={treeStage(p, now)} size={150} />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="numLarge" style={{ fontSize: 36, lineHeight: 42 }}>{ecoin(p.ecoin_awarded)}</T>
          <T style={{ fontFamily: fonts.displaySemi, fontSize: 14, color: colors.muted }}>{cur}</T>
        </View>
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
              {s.when ? <T v="caption">{shortDate(s.when)}</T> : null}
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

      {state === 'due' ? (
        <Button label={t('action.takeFollowup')} onPress={() => router.push({ pathname: '/prove', params: { followup: p.id } })} />
      ) : null}
      <Button kind="outline" label={t('action.backHome')} onPress={() => router.replace('/')} />
    </Screen>
  );
}

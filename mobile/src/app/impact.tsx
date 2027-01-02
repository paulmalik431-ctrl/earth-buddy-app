import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Button, Card, Row, Screen, SectionHeader, StatusPill, T } from '@/components/ui';
import { useWallet } from '@/hooks/useWallet';
import { shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

/** The user's own record: what they planted, what was verified, what is due next. */
export default function Impact() {
  const router = useRouter();
  const { t } = useI18n();
  const wallet = useWallet(1);
  const trees = wallet.plantings;
  const verified = trees.filter((p) => p.status === 'verified').length;
  const followups = trees.filter((p) => !!p.followup_submitted_at).length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title">{t('impact.title')}</T>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          { n: verified, label: t('impact.trees') },
          { n: followups, label: t('impact.followups') },
          { n: trees.length, label: t('impact.actions') },
        ].map((s) => (
          <Card key={s.label} style={{ flex: 1, padding: 12 }}>
            <T v="mono" style={{ fontSize: 22, color: colors.lime }}>{s.n}</T>
            <T v="caption">{s.label}</T>
          </Card>
        ))}
      </View>

      <Card style={{ padding: 16, gap: 8 }}>
        <T v="label">{t('impact.week')}</T>
        <T v="caption" style={{ fontSize: 13 }}>{t('impact.weekBody')}</T>
        <Button label={t('impact.prove')} onPress={() => router.push('/prove')} />
      </Card>

      <View>
        <SectionHeader title={t('impact.yourTrees')} />
        <Card>
          {trees.length === 0 ? (
            <Row title={t('impact.none')} last />
          ) : (
            trees.map((p, i) => (
              <Row
                key={p.id}
                title={shortDate(p.planted_at ?? p.created_at)}
                subtitle={p.followup_due_at && !p.followup_submitted_at ? t('impact.nextCheck', { date: shortDate(p.followup_due_at) }) : undefined}
                right={<StatusPill status={p.status === 'verified' ? 'Verified' : p.status === 'rejected' ? 'Rejected' : 'Pending'} />}
                onPress={() => router.push({ pathname: '/action/[id]', params: { id: p.id } })}
                last={i === trees.length - 1}
              />
            ))
          )}
        </Card>
      </View>
    </Screen>
  );
}

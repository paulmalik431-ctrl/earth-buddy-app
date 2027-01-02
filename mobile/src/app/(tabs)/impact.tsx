import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Seedling } from '@/components/Seedling';
import { Button, Card, Screen, SectionHeader, T } from '@/components/ui';
import { useCircle } from '@/hooks/useCircle';
import { useWallet } from '@/hooks/useWallet';
import { Banner } from '@/lib/ads';
import { shortDate } from '@/lib/format';
import { useI18n, type Key } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { actedSince, treeCounts, treeStage, treeState, type TreeState } from '@/lib/trees';
import { useEarn, useEarnRefresh } from '@/state/earn';
import { badges } from '@/state/streak';

// Label and colour for each state of a tree.
const LOOK: Record<TreeState, { label: Key; color: string }> = {
  planted: { label: 'tree.submitted', color: colors.muted },
  due: { label: 'todo.followup', color: colors.lime },
  verified: { label: 'tree.verified', color: colors.lime },
  rejected: { label: 'tree.rejected', color: colors.danger },
};

const startOfWeek = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

/** The user's own record: the trees they planted, what is due next, and what they have earned the right to show. */
export default function Impact() {
  const router = useRouter();
  const { t } = useI18n();
  const wallet = useWallet(1);
  useEarnRefresh();
  const earn = useEarn();
  const circle = useCircle();
  const trees = wallet.plantings;
  const { planted, verified } = treeCounts(trees);
  const doneThisWeek = actedSince(trees, startOfWeek());
  const earnedBadges = badges({ best: earn.best, trees: planted, verified, friends: circle.friends.length });
  const count = earnedBadges.filter((b) => b.earned).length;

  return (
    <Screen>
      <T v="title">{t('impact.forest')}</T>

      {trees.length === 0 ? (
        <Card tone="forest" style={{ padding: 24, alignItems: 'center', gap: 10 }}>
          <Seedling stage={0} size={150} />
          <T v="h2" style={{ textAlign: 'center' }}>{t('impact.emptyTitle')}</T>
          <T v="caption" style={{ textAlign: 'center' }}>{t('impact.emptyBody')}</T>
          <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
            <Button label={t('impact.prove')} onPress={() => router.push('/prove')} />
          </View>
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          <T v="caption">{t('impact.summary', { planted, verified })}</T>
          <View style={styles.grid}>
            {trees.map((p) => {
              const state = treeState(p);
              const look = LOOK[state];
              const waiting = state === 'planted' || state === 'due';
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(look.label)}, ${shortDate(p.planted_at ?? p.created_at)}`}
                  onPress={() =>
                    state === 'due'
                      ? router.push({ pathname: '/prove', params: { followup: p.id } })
                      : router.push({ pathname: '/action/[id]', params: { id: p.id } })
                  }
                  style={[styles.tree, state === 'due' && { borderColor: colors.lime }]}
                >
                  <Seedling stage={treeStage(p)} size={104} />
                  <T v="label" style={{ fontSize: 13, color: look.color }} numberOfLines={1}>{t(look.label)}</T>
                  <T v="caption" style={{ fontSize: 11 }} numberOfLines={1}>
                    {waiting && p.followup_due_at ? t('tree.checkBy', { date: shortDate(p.followup_due_at) }) : shortDate(p.planted_at ?? p.created_at)}
                  </T>
                </Pressable>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel={t('impact.prove')} onPress={() => router.push('/prove')} style={[styles.tree, styles.add]}>
              <View style={styles.addButton}>
                <Icon.Camera size={22} color={colors.navy} />
              </View>
              <T v="label" style={{ fontSize: 13 }}>{t('impact.prove')}</T>
            </Pressable>
          </View>
        </View>
      )}

      <Card style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[styles.weekDot, doneThisWeek && { backgroundColor: colors.lime, borderColor: colors.lime }]}>
            {doneThisWeek ? <Icon.Check size={14} color={colors.navy} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <T v="label">{t('impact.week')}</T>
            <T v="caption" style={{ fontSize: 12, color: doneThisWeek ? colors.success : colors.muted }}>
              {t(doneThisWeek ? 'impact.weekDone' : 'impact.weekOpen')}
            </T>
          </View>
        </View>
        <T v="caption">{t('impact.weekBody')}</T>
      </Card>

      <View>
        <SectionHeader title={t('impact.badges')} action={t('badge.count', { n: count, total: earnedBadges.length })} />
        <View style={styles.badges}>
          {earnedBadges.map((b) => (
            <View key={b.id} style={styles.badge} accessibilityLabel={`${t(`badge.${b.id}` as Key)}${b.earned ? '' : `, ${t('badge.locked')}`}`}>
              <View style={[styles.medal, b.earned && { backgroundColor: colors.forest, borderColor: colors.lime }]}>
                {!b.earned ? (
                  <Icon.Lock />
                ) : ['firstTree', 'verifiedTree', 'keeper', 'grove'].includes(b.id) ? (
                  <Icon.Sprout size={24} />
                ) : b.id === 'circle' ? (
                  <Icon.Community size={22} color={colors.lime} />
                ) : (
                  <Icon.Flame size={24} />
                )}
              </View>
              <T v="caption" style={{ fontSize: 11, textAlign: 'center', color: b.earned ? colors.ink : colors.faint }} numberOfLines={2}>
                {t(`badge.${b.id}` as Key)}
              </T>
            </View>
          ))}
        </View>
      </View>

      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tree: {
    width: '31.2%',
    minHeight: 168,
    backgroundColor: colors.forest,
    borderWidth: 1,
    borderColor: colors.forestLine,
    borderRadius: 20,
    alignItems: 'center',
    paddingBottom: 12,
    paddingHorizontal: 4,
    gap: 2,
  },
  add: { justifyContent: 'center', gap: 10, backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: colors.line },
  addButton: { width: 48, height: 48, borderRadius: 999, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  weekDot: { width: 26, height: 26, borderRadius: 999, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  badge: { width: '20%', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  medal: { width: 52, height: 52, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
});

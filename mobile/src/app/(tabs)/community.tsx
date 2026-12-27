import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icons';
import { useCircle } from '@/hooks/useCircle';
import { Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useWallet } from '@/hooks/useWallet';
import { seasonMonth } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { REFERRAL_REWARDS } from '@/lib/platformRules';
import { supabase } from '@/lib/supabase';
import { Banner } from '@/lib/ads';
import { colors, fonts } from '@/lib/theme';

type Leader = { user_id: string; global_rank: number; country: string | null; total_mined: number };

export default function Community() {
  const { t } = useI18n();
  const userId = useUserId();
  const wallet = useWallet(1);
  const circle = useCircle();
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(0);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    setForUser(userId);
    setLeaders([]);
    setCode(null);
    setInvited(0);
  }

  const load = useCallback(async () => {
    if (!userId) return;
    const [lb, profile, refs] = await Promise.all([
      supabase.rpc('get_leaderboard_top', { p_season_month: seasonMonth(), p_limit: 10 }),
      supabase.from('profiles').select('referral_code').eq('id', userId).maybeSingle(),
      supabase.from('referrals').select('id', { count: 'exact', head: true }).eq('inviter_id', userId),
    ]);
    setLeaders((lb.data as Leader[]) ?? []);
    setCode((profile.data?.referral_code as string | null) ?? null);
    setInvited(refs.count ?? 0);
  }, [userId]);

  // Loads on open and whenever the tab comes back into view.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const verified = wallet.plantings.filter((p) => p.status === 'verified').length;
  const growing = wallet.plantings.filter((p) => !!p.followup_submitted_at).length;

  const share = () =>
    code &&
    Share.share({
      message: `${REFERRAL_REWARDS ? t('community.shareMsgCode', { code }) : t('community.shareMsg')} https://www.ecotechnologiesgroup.com`,
    });

  return (
    <Screen>
      <T v="title">{t('community.title')}</T>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          { n: verified, label: t('community.treesVerified') },
          { n: growing, label: t('community.followedUp') },
          { n: invited, label: t('community.invited') },
        ].map((s) => (
          <Card key={s.label} style={{ flex: 1, padding: 12 }}>
            <T v="mono" style={{ fontSize: 22, color: colors.lime }}>{s.n}</T>
            <T v="caption">{s.label}</T>
          </Card>
        ))}
      </View>

      <View>
        <SectionHeader title={t('circle.title')} />
        <Card>
          {circle.friends.length === 0 ? (
            <Row title={t('circle.empty')} last />
          ) : (
            circle.friends.map((f, i) => (
              <Row
                key={f.friend_id}
                title={f.first_name}
                subtitle={`${f.active_today ? t('circle.activeToday') : t('circle.notYet')}${f.is_inviter ? ` · ${t('circle.inviter')}` : ''}`}
                right={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      <Icon.Flame size={16} active={f.streak_days > 0} />
                      <T v="mono" style={{ color: colors.muted }}>{f.streak_days}</T>
                    </View>
                    {!f.active_today ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('circle.nudge')} ${f.first_name}`}
                        onPress={() => Share.share({ message: `${t('circle.nudgeMsg', { name: f.first_name })} https://www.ecotechnologiesgroup.com` })}
                        style={styles.nudge}
                        hitSlop={6}
                      >
                        <T style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.navy }}>{t('circle.nudge')}</T>
                      </Pressable>
                    ) : null}
                  </View>
                }
                last={i === circle.friends.length - 1}
              />
            ))
          )}
        </Card>
      </View>

      <View>
        <SectionHeader title={t('community.leaderboard')} />
        <Card>
          {leaders.length === 0 ? (
            <Row title={t('community.noRankings')} last />
          ) : (
            leaders.map((l, i) => (
              <View key={l.user_id} style={l.user_id === userId ? { backgroundColor: colors.raisedDeep } : undefined}>
                <Row
                  title={`${l.global_rank}. ${l.user_id === userId ? t('community.you') : l.country ?? t('community.member')}`}
                  right={<T v="mono" style={{ color: colors.muted }}>{Number(l.total_mined).toFixed(2)}</T>}
                  last={i === leaders.length - 1}
                />
              </View>
            ))
          )}
        </Card>
      </View>

      <Card style={{ backgroundColor: colors.lime, padding: 18, gap: 10, borderRadius: 24 }}>
        <T style={{ fontFamily: fonts.display, fontSize: 18, color: colors.navy }}>{t('community.inviteTitle')}</T>
        <T style={{ fontFamily: fonts.body, fontSize: 13, color: colors.navy }}>
          {REFERRAL_REWARDS ? t('community.inviteBonus') : t('community.inviteShare')}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: colors.navy, justifyContent: 'center', paddingHorizontal: 16 }}>
            <T v="mono" style={{ color: colors.lime, fontSize: 14 }}>{code ?? '…'}</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('community.shareLabel')}
            onPress={share}
            style={{ height: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2, borderColor: colors.navy, justifyContent: 'center' }}
          >
            <T style={{ fontFamily: fonts.displayBold, fontSize: 14, color: colors.navy }}>{t('community.share')}</T>
          </Pressable>
        </View>
      </Card>
      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  nudge: { backgroundColor: colors.lime, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});

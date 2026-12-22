import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useWallet } from '@/hooks/useWallet';
import { seasonMonth } from '@/lib/format';
import { REFERRAL_REWARDS } from '@/lib/platformRules';
import { supabase } from '@/lib/supabase';
import { colors, fonts } from '@/lib/theme';

type Leader = { user_id: string; global_rank: number; country: string | null; total_mined: number };

export default function Community() {
  const userId = useUserId();
  const wallet = useWallet(1);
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
      message: REFERRAL_REWARDS
        ? `Join me on ECO: plant trees and prove it with your phone. Use my code ${code} when you sign up. https://www.ecotechnologiesgroup.com`
        : 'Join me on ECO: plant trees and prove it with your phone. https://www.ecotechnologiesgroup.com',
    });

  return (
    <Screen>
      <T v="title">Community</T>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          { n: verified, label: 'trees verified' },
          { n: growing, label: 'followed up' },
          { n: invited, label: 'friends invited' },
        ].map((s) => (
          <Card key={s.label} style={{ flex: 1, padding: 12 }}>
            <T v="mono" style={{ fontSize: 22, color: colors.lime }}>{s.n}</T>
            <T v="caption">{s.label}</T>
          </Card>
        ))}
      </View>

      <View>
        <SectionHeader title="Leaderboard this month" />
        <Card>
          {leaders.length === 0 ? (
            <Row title="No rankings yet this month" last />
          ) : (
            leaders.map((l, i) => (
              <View key={l.user_id} style={l.user_id === userId ? { backgroundColor: colors.raisedDeep } : undefined}>
                <Row
                  title={`${l.global_rank}. ${l.user_id === userId ? 'You' : l.country ?? 'ECO member'}`}
                  right={<T v="mono" style={{ color: colors.muted }}>{Number(l.total_mined).toFixed(2)}</T>}
                  last={i === leaders.length - 1}
                />
              </View>
            ))
          )}
        </Card>
      </View>

      <Card style={{ backgroundColor: colors.lime, padding: 18, gap: 10, borderRadius: 24 }}>
        <T style={{ fontFamily: fonts.display, fontSize: 18, color: colors.navy }}>Invite a friend</T>
        <T style={{ fontFamily: fonts.body, fontSize: 13, color: colors.navy }}>
          {REFERRAL_REWARDS
            ? 'You both get a bonus when they complete their first verified action.'
            : 'Share ECO with friends who want to plant trees.'}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: colors.navy, justifyContent: 'center', paddingHorizontal: 16 }}>
            <T v="mono" style={{ color: colors.lime, fontSize: 14 }}>{code ?? '…'}</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share your invite code"
            onPress={share}
            style={{ height: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2, borderColor: colors.navy, justifyContent: 'center' }}
          >
            <T style={{ fontFamily: fonts.displayBold, fontSize: 14, color: colors.navy }}>Share</T>
          </Pressable>
        </View>
      </Card>
    </Screen>
  );
}

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Avatar, Button, Card, Row, Screen, SectionHeader, Segmented, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { useCircle } from '@/hooks/useCircle';
import { useProfile } from '@/hooks/useProfile';
import { Banner } from '@/lib/ads';
import { countryCode, countryFlag, countryName } from '@/lib/countries';
import { ecoin } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { joinByCode, useInviteCodes } from '@/lib/invites';
import { INVITE_PERK_COPY } from '@/lib/platformRules';
import { supabase } from '@/lib/supabase';
import { colors, fonts } from '@/lib/theme';

type Scope = 'friends' | 'country' | 'world';
type Leader = { rank: number; user_id: string; first_name: string | null; country: string | null; earned: number; is_me: boolean };
const SITE = 'https://www.ecotechnologiesgroup.com/eco-app/';

export default function Community() {
  const { t, cur } = useI18n();
  const userId = useUserId();
  const { profile } = useProfile();
  const circle = useCircle();
  const [scope, setScope] = useState<Scope>('world');
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  // null until known; false when the backend has no live leaderboard yet.
  const [boardOn, setBoardOn] = useState<boolean | null>(null);
  // Codes are offered only where the backend can resolve them.
  const codesOn = useInviteCodes();
  const [codeInput, setCodeInput] = useState('');
  const [joinState, setJoinState] = useState<{ busy: boolean; note: string | null; ok: boolean }>({ busy: false, note: null, ok: false });
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    setForUser(userId);
    setLeaders(null);
    setBoardOn(null);
  }
  const code = profile?.referral_code ?? null;
  const country = profile?.country ?? null;

  const loadBoard = useCallback(
    async (s: Scope) => {
      if (!userId) return;
      const { data, error } = await supabase.rpc('get_leaderboard_live', {
        p_scope: s,
        // Older profiles hold a typed country name, newer ones a code: send both.
        p_country: countryCode(country),
        p_country_name: country ? countryName(country) : null,
        p_limit: 25,
      });
      if (error) {
        // Not deployed yet (or unreachable): say nothing rather than show an empty board forever.
        setBoardOn((on) => on ?? false);
        return;
      }
      setBoardOn(true);
      setLeaders((data as Leader[]) ?? []);
    },
    [userId, country],
  );

  useFocusEffect(
    useCallback(() => {
      loadBoard(scope).catch(() => undefined);
    }, [loadBoard, scope]),
  );

  const share = () =>
    Share.share({
      message: `${codesOn && code ? t('community.shareMsgCode', { code }) : t('community.shareMsg')} ${SITE}`,
    }).catch(() => undefined);

  const hasInviter = circle.friends.some((f) => f.is_inviter);
  const join = async () => {
    if (!codeInput.trim() || !userId) return;
    setJoinState({ busy: true, note: null, ok: false });
    const r = await joinByCode(codeInput, userId, code).catch(() => ({ state: 'error' as const, name: undefined }));
    if (r.state !== 'joined') {
      const note = { bad: t('invite.bad'), own: t('invite.own'), already: t('invite.already'), error: t('auth.genericError') }[r.state];
      return setJoinState({ busy: false, note, ok: false });
    }
    setCodeInput('');
    setJoinState({ busy: false, note: t('invite.joined', { name: r.name ?? t('community.member') }), ok: true });
    circle.reload().catch(() => undefined);
  };

  return (
    <Screen>
      <T v="title">{t('community.title')}</T>

      {codesOn || circle.friends.length > 0 ? (
        <View>
          <SectionHeader title={t('circle.title')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingRight: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('community.shareLabel')} onPress={share} style={styles.person}>
              <View style={styles.addRing}>
                <Icon.UserPlus />
              </View>
              <T v="caption" style={{ fontSize: 12, color: colors.lime }}>{t('circle.invite')}</T>
            </Pressable>
            {circle.friends.map((f) => (
              <Pressable
                key={f.friend_id}
                accessibilityRole="button"
                accessibilityLabel={`${f.first_name}, ${f.active_today ? t('circle.activeToday') : `${t('circle.notYet')}. ${t('circle.nudge')}`}`}
                disabled={f.active_today}
                onPress={() => Share.share({ message: `${t('circle.nudgeMsg', { name: f.first_name })} ${SITE}` }).catch(() => undefined)}
                style={styles.person}
              >
                <Avatar name={f.first_name} size={58} active={f.active_today} />
                <T v="caption" style={{ fontSize: 12, color: colors.ink }} numberOfLines={1}>{f.first_name}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Icon.Flame size={12} active={f.streak_days > 0} />
                  <T v="num" style={{ fontSize: 11, color: colors.muted }}>{f.streak_days}</T>
                </View>
              </Pressable>
            ))}
          </ScrollView>
          {circle.friends.length === 0 ? <T v="caption" style={{ marginTop: 12 }}>{t('circle.empty')}</T> : null}
          {circle.friends.some((f) => !f.active_today) ? <T v="caption" style={{ marginTop: 10, fontSize: 12 }}>{t('circle.nudgeHint')}</T> : null}
        </View>
      ) : null}

      {boardOn ? (
        <View style={{ gap: 10 }}>
          <SectionHeader title={t('lb.title')} />
          <Segmented
            value={scope}
            onChange={(s) => {
              setScope(s);
              setLeaders(null);
            }}
            options={[
              { value: 'world', label: t('lb.world') },
              { value: 'country', label: country ? `${countryFlag(country)} ${countryName(country)}`.trim() : t('lb.country') },
              { value: 'friends', label: t('lb.friends') },
            ]}
          />
          <Card>
            {leaders === null ? (
              <Row title={t('common.loading')} last />
            ) : leaders.length === 0 ? (
              <View style={{ padding: 16 }}>
                <T v="caption">{t(scope === 'friends' ? 'lb.emptyFriends' : 'lb.empty')}</T>
              </View>
            ) : (
              leaders.map((l, i) => (
                <View key={l.user_id} style={l.is_me ? { backgroundColor: colors.raisedDeep } : undefined}>
                  <Row
                    icon={<T v="num" style={{ color: l.rank <= 3 ? colors.lime : colors.muted, fontSize: 13 }}>{l.rank}</T>}
                    title={l.is_me ? t('community.you') : l.first_name || t('community.member')}
                    subtitle={l.country ? `${countryFlag(l.country)} ${countryName(l.country)}`.trim() : undefined}
                    right={<T v="num" style={{ color: l.is_me ? colors.lime : colors.ink }}>{ecoin(l.earned, l.earned < 1 ? 4 : 2)}</T>}
                    last={i === leaders.length - 1}
                  />
                </View>
              ))
            )}
          </Card>
          <T v="caption" style={{ fontSize: 12, color: colors.faint }}>{t('lb.note', { cur })}</T>
        </View>
      ) : null}

      <Card style={{ backgroundColor: colors.lime, padding: 20, gap: 12, borderRadius: 28 }}>
        <T style={{ fontFamily: fonts.display, fontSize: 20, color: colors.navy }}>{t('community.inviteTitle')}</T>
        <T style={{ fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 20, color: colors.navy }}>
          {!codesOn ? t('community.invitePlain') : INVITE_PERK_COPY ? t('community.inviteBonus') : t('community.inviteShare')}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {codesOn ? (
            <View style={styles.code} accessibilityLabel={code ?? ''}>
              <T style={{ fontFamily: fonts.displayBold, fontSize: 16, letterSpacing: 2, color: colors.lime }}>{code ?? '······'}</T>
            </View>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={t('community.shareLabel')} onPress={share} style={[styles.share, !codesOn && { flex: 1 }]}>
            <T style={{ fontFamily: fonts.displayBold, fontSize: 15, color: colors.lime }}>{t('community.share')}</T>
          </Pressable>
        </View>
      </Card>

      {codesOn && !hasInviter ? (
        <View style={{ gap: 8 }}>
          <T v="label">{t('invite.have')}</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              accessibilityLabel={t('invite.enter')}
              placeholder={t('invite.enter')}
              placeholderTextColor={colors.faint}
              value={codeInput}
              onChangeText={setCodeInput}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              style={styles.input}
            />
            <View style={{ width: 96 }}>
              <Button kind="outline" label={t('invite.join')} onPress={join} loading={joinState.busy} disabled={codeInput.trim().length < 4} />
            </View>
          </View>
          {joinState.note ? <T v="caption" style={{ color: joinState.ok ? colors.success : colors.danger }}>{joinState.note}</T> : null}
        </View>
      ) : null}

      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  person: { width: 66, alignItems: 'center', gap: 4 },
  addRing: {
    width: 58,
    height: 58,
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { flex: 1, height: 52, borderRadius: 999, backgroundColor: colors.navy, justifyContent: 'center', paddingHorizontal: 20 },
  share: { height: 52, paddingHorizontal: 24, borderRadius: 999, backgroundColor: colors.navy, justifyContent: 'center', alignItems: 'center' },
  input: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.raised,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    letterSpacing: 1,
  },
});

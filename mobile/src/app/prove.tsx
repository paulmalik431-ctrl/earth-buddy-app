import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/icons';
import { Button, Card, T } from '@/components/ui';
import { useUserId } from '@/hooks/useAuth';
import { checkInToday } from '@/state/earn';
import { showInterstitialAtBreak } from '@/lib/ads';
import { proofErrorKey } from '@/lib/errors';
import { useI18n } from '@/lib/i18n';
import { supabase, SUPABASE_URL } from '@/lib/supabase';
import { colors } from '@/lib/theme';

type Shot = { uri: string; lat: number; lng: number; accuracy: number | null };

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

export default function Prove() {
  const router = useRouter();
  const { t } = useI18n();
  const userId = useUserId();
  const { followup } = useLocalSearchParams<{ followup?: string }>();
  const [camPerm, requestCam] = useCameraPermissions();
  const [locPerm, requestLoc] = Location.useForegroundPermissions();
  const cam = useRef<CameraView>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = camPerm?.granted && locPerm?.granted;

  const capture = async () => {
    setError(null);
    try {
      const [photo, pos] = await Promise.all([
        cam.current?.takePictureAsync({ quality: 0.7, exif: false }),
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      ]);
      if (!photo) return;
      setShot({ uri: photo.uri, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
    } catch {
      setError(t('prove.captureFail'));
    }
  };

  const submit = async () => {
    if (!shot || !userId) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = await new File(shot.uri).arrayBuffer();
      const hash = toHex(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes));
      const path = `${userId}/${Date.now()}_${hash.slice(0, 12)}.jpg`;
      const up = await supabase.storage.from('tree-plantings').upload(path, bytes, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      // The record keeps a link to the photo. A signed link is preferred; where the
      // backend refuses to sign (its read policy calls a role check ordinary accounts
      // may not run), the photo's own address is stored instead, so the tree is still
      // submitted and the photo stays reachable by its path.
      const signed = await supabase.storage.from('tree-plantings').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      const photoUrl = signed.data?.signedUrl ?? `${SUPABASE_URL}/storage/v1/object/authenticated/tree-plantings/${path}`;
      if (signed.error) console.log(`[prove] signed link refused: ${signed.error.message}`);

      const res = followup
        ? await supabase.rpc('submit_planting_followup', {
            p_planting_id: followup,
            p_followup_photo_url: photoUrl,
            p_followup_photo_hash: hash,
            p_current_lat: shot.lat,
            p_current_lng: shot.lng,
          })
        : await supabase.rpc('submit_planting', {
            p_gps_lat: shot.lat,
            p_gps_lng: shot.lng,
            p_photo_url: photoUrl,
            p_photo_hash: hash,
          });
      if (res.error) throw res.error;
      // A proved action keeps the streak for today.
      checkInToday(followup ? 'followup' : 'action').catch(() => undefined);
      const plantingId = followup ?? (res.data as { planting_id?: string } | null)?.planting_id;
      showInterstitialAtBreak();
      if (plantingId) router.replace({ pathname: '/action/[id]', params: { id: plantingId, submitted: '1' } });
      else router.back();
    } catch (e) {
      console.log(`[prove] submit failed: ${String((e as { message?: string })?.message ?? e)}`);
      setError(t(proofErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <SafeAreaView style={[styles.screen, { padding: 24, justifyContent: 'center', gap: 16 }]}>
        <T v="title">{t('prove.permTitle')}</T>
        <T v="body" style={{ color: colors.muted }}>{t('prove.permBody')}</T>
        <Button
          label={t('prove.allow')}
          onPress={async () => {
            if (!camPerm?.granted) await requestCam();
            if (!locPerm?.granted) await requestLoc();
          }}
        />
        <Button kind="text" label={t('prove.notNow')} onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="label" style={{ flex: 1, textAlign: 'center' }}>{followup ? t('prove.followupTitle') : t('prove.title')}</T>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.viewfinder}>
        {shot ? (
          <Image source={{ uri: shot.uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={t('prove.yourPhoto')} />
        ) : (
          <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" />
        )}
      </View>

      <View style={{ padding: 20, gap: 12 }}>
        <Card style={{ padding: 12, gap: 4 }}>
          <T v="caption">
            {shot
              ? `${t('prove.location', { lat: shot.lat.toFixed(5), lng: shot.lng.toFixed(5) })}${shot.accuracy ? ` ${t('prove.accuracy', { m: Math.round(shot.accuracy) })}` : ''}`
              : followup
                ? t('prove.followupHint')
                : t('prove.hint')}
          </T>
          <T v="caption" style={{ color: colors.warning }}>{t('prove.review')}</T>
        </Card>
        {error ? <T v="caption" style={{ color: colors.danger }}>{error}</T> : null}
        {shot ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button kind="outline" label={t('prove.retake')} onPress={() => setShot(null)} disabled={busy} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={t('prove.submit')} onPress={submit} loading={busy} />
            </View>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={t('prove.take')} onPress={capture} style={styles.shutter}>
            <View style={styles.shutterInner} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  viewfinder: { flex: 1, marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.raised },
  shutter: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 58, height: 58, borderRadius: 999, backgroundColor: colors.lime },
});

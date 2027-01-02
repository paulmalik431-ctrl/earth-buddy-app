import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useAuth';

export type Profile = {
  first_name: string | null;
  last_name: string | null;
  country: string | null;
  referral_code: string | null;
};

export const isProfileComplete = (p: Profile | null) => !!(p?.first_name && p?.last_name && p?.country);

// The profile this phone last saw for each account. A complete profile never
// becomes incomplete, so a returning user goes straight to Home with no
// blank moment while the server answers.
const memory = new Map<string, Profile>();
const cacheKey = (uid: string) => `eco.cache.profile.${uid}`;

const FIELDS = 'first_name, last_name, country, referral_code';

/** The signed-in user's own profile row. Cleared whenever the user changes. */
export function useProfile() {
  const userId = useUserId();
  const [profile, setProfile] = useState<Profile | null>(() => (userId ? memory.get(userId) ?? null : null));
  const [loaded, setLoaded] = useState(() => !!userId && memory.has(userId));
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    setForUser(userId);
    setProfile(userId ? memory.get(userId) ?? null : null);
    setLoaded(!!userId && memory.has(userId));
  }

  const accept = useCallback((uid: string, p: Profile | null) => {
    if (p) {
      memory.set(uid, p);
      if (isProfileComplete(p)) AsyncStorage.setItem(cacheKey(uid), JSON.stringify(p)).catch(() => undefined);
    }
    setProfile(p);
    setLoaded(true);
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('profiles').select(FIELDS).eq('id', userId).maybeSingle();
    // Drop a late reply if another user signed in meanwhile.
    if ((await supabase.auth.getSession()).data.session?.user.id !== userId) return;
    // Offline: keep the saved profile instead of treating the account as new.
    if (error && memory.has(userId)) return;
    accept(userId, (data as Profile | null) ?? null);
  }, [userId, accept]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    (async () => {
      if (!memory.has(userId)) {
        const saved = await AsyncStorage.getItem(cacheKey(userId)).catch(() => null);
        if (alive && saved) {
          try {
            const p = JSON.parse(saved) as Profile;
            memory.set(userId, p);
            setProfile(p);
            setLoaded(true);
          } catch {
            /* ignore a damaged cache entry */
          }
        }
      }
      const { data, error } = await supabase.from('profiles').select(FIELDS).eq('id', userId).maybeSingle();
      if (!alive) return;
      if (error && memory.has(userId)) return;
      accept(userId, (data as Profile | null) ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [userId, accept]);

  return { profile, loaded, reload: load };
}

/** On sign-out or account deletion: forget what this phone cached for the account. */
export async function forgetProfile(uid: string) {
  memory.delete(uid);
  await AsyncStorage.multiRemove([cacheKey(uid), `eco.cache.balance.${uid}`]).catch(() => undefined);
}

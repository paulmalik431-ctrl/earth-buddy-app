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

/** The signed-in user's own profile row. Cleared whenever the user changes. */
export function useProfile() {
  const userId = useUserId();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    setForUser(userId);
    setProfile(null);
    setLoaded(false);
  }

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('profiles')
      .select('first_name, last_name, country, referral_code')
      .eq('id', userId)
      .maybeSingle();
    // Drop a late reply if another user signed in meanwhile.
    if ((await supabase.auth.getSession()).data.session?.user.id !== userId) return;
    setProfile((data as Profile | null) ?? null);
    setLoaded(true);
  }, [userId]);

  useEffect(() => {
    let active = true;
    if (userId) {
      supabase
        .from('profiles')
        .select('first_name, last_name, country, referral_code')
        .eq('id', userId)
        .maybeSingle()
        .then(({ data }) => {
          if (!active) return;
          setProfile((data as Profile | null) ?? null);
          setLoaded(true);
        });
    }
    return () => {
      active = false;
    };
  }, [userId]);

  return { profile, loaded, reload: load };
}

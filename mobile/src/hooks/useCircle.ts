import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useAuth';

export type CircleFriend = {
  friend_id: string;
  first_name: string;
  streak_days: number;
  active_today: boolean;
  is_inviter: boolean;
};

/** Friends linked by invites (who invited you, whom you invited) and whether they were active today. */
export function useCircle() {
  const userId = useUserId();
  const [friends, setFriends] = useState<CircleFriend[]>([]);
  const load = useCallback(async () => {
    if (!userId) return setFriends([]);
    const { data, error } = await supabase.rpc('get_circle_today');
    if (!error) setFriends((data as CircleFriend[]) ?? []);
  }, [userId]);
  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load]),
  );
  return { friends, reload: load };
}

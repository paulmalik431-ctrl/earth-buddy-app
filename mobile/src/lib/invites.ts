import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export type JoinResult = {
  /** joined: now in the friend's circle. bad: no such code. own: your own code. already: you joined a circle before. */
  state: 'joined' | 'bad' | 'own' | 'already' | 'error';
  /** The friend's first name, when joined. */
  name?: string;
};

/**
 * Joins the circle of the friend who owns this invite code. The server looks
 * the code up and records the link (one inviter per person). Backends that do
 * not have that function yet are handled the earlier way: find the owner of
 * the code, then record the sign-up through the Edge Function.
 */
export async function joinByCode(raw: string, userId: string, ownCode?: string | null): Promise<JoinResult> {
  const code = raw.trim().toUpperCase();
  if (!code) return { state: 'bad' };
  if (ownCode && code === ownCode.trim().toUpperCase()) return { state: 'own' };

  const rpc = await supabase.rpc('join_circle_by_code', { p_code: code });
  if (!rpc.error) {
    const r = rpc.data as { state?: JoinResult['state']; first_name?: string | null } | null;
    const state = r?.state;
    if (state === 'joined' || state === 'bad' || state === 'own' || state === 'already') {
      return { state, name: r?.first_name ?? undefined };
    }
    return { state: 'error' };
  }

  const { data: inviter, error: lookupError } = await supabase
    .from('profiles')
    .select('id, first_name')
    .eq('referral_code', code)
    .maybeSingle();
  if (lookupError) return { state: 'error' };
  if (!inviter) return { state: 'bad' };
  if (inviter.id === userId) return { state: 'own' };
  const { error } = await supabase.functions.invoke('award-referral-boost', {
    body: { inviter_id: inviter.id, invitee_id: userId, action: 'record_signup' },
  });
  if (error) return { state: 'error' };
  const first = typeof inviter.first_name === 'string' ? inviter.first_name.trim().split(/\s+/)[0] : '';
  return { state: 'joined', name: first || undefined };
}

let available: Promise<boolean> | null = null;

/**
 * Whether this backend can resolve invite codes. It can once
 * join_circle_by_code exists; before that an ordinary account is not allowed
 * to look up another account's code, so the app does not offer codes at all
 * rather than take one and do nothing with it. Asked once per app run; an
 * empty code is refused by the function before it reads or writes anything.
 */
export function inviteCodesAvailable(): Promise<boolean> {
  available ??= Promise.resolve(supabase.rpc('join_circle_by_code', { p_code: '' }))
    .then(({ error }) => !error)
    .catch(() => false);
  return available;
}

/** Whether invite codes can be offered, for screens: false until the backend has answered. */
export function useInviteCodes(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    inviteCodesAvailable().then((v) => alive && setOn(v));
    return () => {
      alive = false;
    };
  }, []);
  return on;
}

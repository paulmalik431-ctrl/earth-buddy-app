
-- ============================================
-- 1. FIX REFERRALS TABLE: Tighten INSERT and UPDATE
-- ============================================

-- Drop overly permissive INSERT policy
DROP POLICY IF EXISTS "System can insert referrals" ON public.referrals;

-- Drop overly permissive UPDATE policy
DROP POLICY IF EXISTS "System can update referrals" ON public.referrals;

-- New INSERT: only authenticated users, and only as invitee (you can only record your own referral signup)
CREATE POLICY "Authenticated users can insert referrals as invitee"
ON public.referrals
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = invitee_id);

-- New UPDATE: only the invitee can update the referral status
CREATE POLICY "Invitees can update their own referrals"
ON public.referrals
FOR UPDATE
TO authenticated
USING (auth.uid() = invitee_id);

-- ============================================
-- 2. FIX SECURITY_AUDIT_LOG: Remove open INSERT
-- ============================================

-- Drop the open INSERT policy - audit logs should only be written by service role (edge functions)
DROP POLICY IF EXISTS "System can insert audit logs" ON public.security_audit_log;

-- ============================================
-- 3. FIX NOTIFICATION_EVENTS: Restrict INSERT to own user_id
-- ============================================

-- Drop the open INSERT policy
DROP POLICY IF EXISTS "System can insert notification events" ON public.notification_events;

-- New INSERT: users can only create notification events for themselves
CREATE POLICY "Users can insert their own notification events"
ON public.notification_events
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

/**
 * STREAK EDGE FUNCTION - Clean, tamper-resistant streak system
 * 
 * All streak mutations go through transactional database functions
 * to prevent race conditions and double-increments.
 * 
 * Actions:
 * - checkin: Record mining for today (called when mining session starts)
 * - recover: Recover a broken streak within grace period (requires ad view)
 * - status: Get current streak status
 * - earn_freeze: Earn a streak freeze (max 2)
 */

console.log('Streak function v3 - Clean transactional system')

// Constants
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730]
const STREAK_BOOSTS: Record<number, number> = {
  3: 0.02, 7: 0.04, 14: 0.06, 30: 0.08, 60: 0.10,
  100: 0.12, 200: 0.13, 365: 0.15, 400: 0.15, 500: 0.15, 730: 0.15
}
const MAX_FREEZES = 2

type StreakAction = 'checkin' | 'recover' | 'status' | 'earn_freeze'

interface StreakRequest {
  action: StreakAction
  timezone?: string
}

interface StreakResponse {
  success: boolean
  streak?: {
    current: number
    best: number
    status: 'full' | 'at_risk' | 'broken' | 'none'
    minedToday: boolean
    canRecover: boolean
    streakBeforeBreak: number
    graceRemainingMs: number
    freezesAvailable: number
    recoveryCount: number
    nextMilestone: number
    daysToNextMilestone: number
    currentBoost: number
  }
  message?: string
  error?: string
}

function getStreakBoost(days: number): number {
  let boost = 0
  for (const [milestone, value] of Object.entries(STREAK_BOOSTS).reverse()) {
    if (days >= parseInt(milestone)) {
      boost = value
      break
    }
  }
  return boost
}

function getNextMilestone(days: number): { milestone: number; daysTo: number } {
  const next = MILESTONES.find(m => m > days) || MILESTONES[MILESTONES.length - 1]
  return { milestone: next, daysTo: Math.max(0, next - days) }
}

function getTodayKey(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
    return formatter.format(new Date())
  } catch {
    return new Date().toISOString().split('T')[0]
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = user.id
    const body = await req.json().catch(() => ({}))
    const { action = 'status', timezone = 'UTC' } = body as StreakRequest

    console.log(`[Streak] User ${userId.slice(0, 8)} action: ${action}`)

    // Admin client for SECURITY DEFINER functions
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    let response: StreakResponse = { success: false }

    switch (action) {
      case 'checkin': {
        const todayKey = getTodayKey(timezone)
        console.log(`[Streak] Check-in for day: ${todayKey}`)

        // Call transactional database function
        const { data, error } = await supabaseAdmin.rpc('record_mining_day', {
          p_user_id: userId,
          p_day_key: todayKey,
          p_timezone: timezone
        })

        if (error) {
          console.error('[Streak] record_mining_day error:', error)
          response = { success: false, error: 'Database error' }
          break
        }

        const result = data as {
          success: boolean
          action: string
          streak: number
          best_streak: number
          old_streak?: number
          can_recover?: boolean
          grace_deadline?: string
          message: string
        }

        const { milestone, daysTo } = getNextMilestone(result.streak)
        const isMilestone = MILESTONES.includes(result.streak) && result.action === 'incremented'

        response = {
          success: true,
          streak: {
            current: result.streak,
            best: result.best_streak,
            status: result.action === 'reset' ? 'broken' : 'full',
            minedToday: true,
            canRecover: result.can_recover || false,
            streakBeforeBreak: result.old_streak || 0,
            graceRemainingMs: result.grace_deadline 
              ? Math.max(0, new Date(result.grace_deadline).getTime() - Date.now())
              : 0,
            freezesAvailable: 0, // Will be fetched from status
            recoveryCount: 0,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(result.streak)
          },
          message: isMilestone
            ? `🎉 ${result.streak}-day milestone! +${(getStreakBoost(result.streak) * 100).toFixed(0)}% boost!`
            : result.message
        }
        break
      }

      case 'recover': {
        console.log('[Streak] Recovery attempt')

        const { data, error } = await supabaseAdmin.rpc('recover_mining_streak', {
          p_user_id: userId
        })

        if (error) {
          console.error('[Streak] recover_mining_streak error:', error)
          response = { success: false, error: 'Database error' }
          break
        }

        const result = data as {
          success: boolean
          action?: string
          streak?: number
          best_streak?: number
          error?: string
          message?: string
        }

        if (!result.success) {
          response = { success: false, error: result.error || 'Recovery failed' }
          break
        }

        const { milestone, daysTo } = getNextMilestone(result.streak || 0)

        response = {
          success: true,
          streak: {
            current: result.streak || 0,
            best: result.best_streak || 0,
            status: 'full',
            minedToday: true,
            canRecover: false,
            streakBeforeBreak: 0,
            graceRemainingMs: 0,
            freezesAvailable: 0,
            recoveryCount: 0,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(result.streak || 0)
          },
          message: result.message || '🔄 Streak recovered!'
        }
        break
      }

      case 'earn_freeze': {
        console.log('[Streak] Earn freeze attempt')

        // Check current freeze count
        const { data: streakData } = await supabaseAdmin
          .from('user_streaks')
          .select('streak_freezes_available')
          .eq('user_id', userId)
          .maybeSingle()

        const currentFreezes = streakData?.streak_freezes_available || 0
        if (currentFreezes >= MAX_FREEZES) {
          response = { success: false, error: `Maximum ${MAX_FREEZES} freezes already stored` }
          break
        }

        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            streak_freezes_available: currentFreezes + 1,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)

        if (updateError) {
          response = { success: false, error: 'Failed to add freeze' }
          break
        }

        response = {
          success: true,
          message: `🧊 Streak freeze earned! (${currentFreezes + 1}/${MAX_FREEZES})`
        }
        break
      }

      case 'status':
      default: {
        console.log('[Streak] Getting status')

        const { data, error } = await supabaseAdmin.rpc('get_streak_status', {
          p_user_id: userId,
          p_timezone: timezone
        })

        if (error) {
          console.error('[Streak] get_streak_status error:', error)
          response = { success: false, error: 'Database error' }
          break
        }

        const result = data as {
          streak: number
          best_streak: number
          status: 'full' | 'at_risk' | 'broken' | 'none'
          mined_today: boolean
          can_recover: boolean
          streak_before_break: number
          grace_remaining_ms: number
          freezes_available: number
          recovery_count: number
        }

        const { milestone, daysTo } = getNextMilestone(result.streak)

        response = {
          success: true,
          streak: {
            current: result.streak,
            best: result.best_streak,
            status: result.status,
            minedToday: result.mined_today,
            canRecover: result.can_recover,
            streakBeforeBreak: result.streak_before_break,
            graceRemainingMs: result.grace_remaining_ms,
            freezesAvailable: result.freezes_available,
            recoveryCount: result.recovery_count,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(result.streak)
          }
        }
        break
      }
    }

    console.log('[Streak] Response:', JSON.stringify(response))
    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('[Streak] Unexpected error:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

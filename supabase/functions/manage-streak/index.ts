import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

console.log("Starting manage-streak function v2 - Comprehensive streak system")

// Constants for streak system
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730]
const STREAK_BOOSTS: Record<number, number> = {
  3: 0.02,    // +2%
  7: 0.04,    // +4%
  14: 0.06,   // +6%
  30: 0.08,   // +8%
  60: 0.10,   // +10%
  100: 0.12,  // +12%
  200: 0.13,  // +13%
  365: 0.15,  // +15% max cap
  400: 0.15,
  500: 0.15,
  730: 0.15
}
const GRACE_WINDOW_HOURS = 2
const MAX_FREEZES = 2
const RECOVERY_COOLDOWN_DAYS = 7
const RECOVERY_WINDOW_HOURS = 12

type StreakAction = 
  | 'checkin'           // Daily check-in (mining session start)
  | 'complete_gig'      // Complete a climate action gig
  | 'use_freeze'        // Use a streak freeze
  | 'recover'           // Recover a broken streak
  | 'get_status'        // Get current streak status
  | 'earn_freeze'       // Earn a streak freeze (from ad or action)
  | 'update_timezone'   // Update user timezone

interface StreakRequest {
  action: StreakAction
  streakType?: 'mining' | 'impact'
  timezone?: string
}

interface StreakResponse {
  success: boolean
  streak?: {
    miningStreak: number
    miningStreakBest: number
    impactStreak: number
    impactStreakBest: number
    streakStatus: 'full' | 'at_risk' | 'broken'
    freezesAvailable: number
    nextMilestone: number
    daysToNextMilestone: number
    currentBoost: number
    canRecover: boolean
    recoveryExpiresIn?: number // hours
  }
  message?: string
  error?: string
}

// Get streak boost multiplier for a given streak
function getStreakBoost(streakDays: number): number {
  let boost = 0
  for (const [milestone, boostValue] of Object.entries(STREAK_BOOSTS).reverse()) {
    if (streakDays >= parseInt(milestone)) {
      boost = boostValue
      break
    }
  }
  return boost
}

// Get next milestone for a streak
function getNextMilestone(streakDays: number): { milestone: number; daysTo: number } {
  const next = MILESTONES.find(m => m > streakDays) || MILESTONES[MILESTONES.length - 1]
  return { milestone: next, daysTo: Math.max(0, next - streakDays) }
}

// Get local date for user's timezone
function getLocalDate(timezone: string): string {
  try {
    const now = new Date()
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
    return formatter.format(now)
  } catch {
    // Fallback to UTC
    return new Date().toISOString().split('T')[0]
  }
}

// Get local hour for grace window check
function getLocalHour(timezone: string): number {
  try {
    const now = new Date()
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hour12: false
    })
    return parseInt(formatter.format(now))
  } catch {
    return new Date().getUTCHours()
  }
}

// Calculate if within grace window
function isInGraceWindow(timezone: string): boolean {
  const hour = getLocalHour(timezone)
  return hour < GRACE_WINDOW_HOURS
}

// Get yesterday's date in user's timezone
function getYesterdayDate(timezone: string): string {
  try {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
    return formatter.format(yesterday)
  } catch {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    return yesterday.toISOString().split('T')[0]
  }
}

// Calculate streak status based on last counted date
function calculateStreakStatus(
  lastCountedDate: string | null,
  timezone: string
): 'full' | 'at_risk' | 'broken' {
  if (!lastCountedDate) return 'broken'
  
  const today = getLocalDate(timezone)
  const yesterday = getYesterdayDate(timezone)
  const inGraceWindow = isInGraceWindow(timezone)
  
  // Already checked in today
  if (lastCountedDate === today) return 'full'
  
  // Checked in yesterday - at risk but not broken
  if (lastCountedDate === yesterday) return 'at_risk'
  
  // In grace window and last check-in was day before yesterday
  // This means they can still count for yesterday
  if (inGraceWindow) {
    const dayBeforeYesterday = new Date()
    dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2)
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
    const dayBeforeYesterdayStr = formatter.format(dayBeforeYesterday)
    
    if (lastCountedDate === dayBeforeYesterdayStr) return 'at_risk'
  }
  
  return 'broken'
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
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      console.error('Authentication failed:', authError)
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = user.id
    console.log(`Processing streak for user: ${userId}`)

    const body = await req.json().catch(() => ({}))
    const { action, streakType = 'mining', timezone: requestTimezone } = body as StreakRequest

    const validActions = ['checkin', 'complete_gig', 'use_freeze', 'recover', 'get_status', 'earn_freeze', 'update_timezone']
    if (!validActions.includes(action)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid action' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseAdmin = createClient(
      SUPABASE_URL,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Fetch or create streak record
    let { data: streakData, error: fetchError } = await supabaseAdmin
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (fetchError) {
      console.error('Error fetching streak:', fetchError)
      return new Response(
        JSON.stringify({ success: false, error: 'Database error' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create initial streak record if doesn't exist
    if (!streakData) {
      console.log('Creating initial streak record')
      const initialTimezone = requestTimezone || 'UTC'
      const { data: newStreak, error: createError } = await supabaseAdmin
        .from('user_streaks')
        .insert({
          user_id: userId,
          current_streak_days: 0,
          mining_streak_best: 0,
          impact_streak_current: 0,
          impact_streak_best: 0,
          streak_freezes_available: 0,
          timezone: initialTimezone,
          streak_status: 'full',
          last_activity_at: new Date().toISOString()
        })
        .select()
        .single()

      if (createError) {
        console.error('Error creating streak:', createError)
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to create streak' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      streakData = newStreak
    }

    const userTimezone = streakData.timezone || 'UTC'
    const todayLocal = getLocalDate(userTimezone)
    const yesterdayLocal = getYesterdayDate(userTimezone)
    const inGraceWindow = isInGraceWindow(userTimezone)

    let response: StreakResponse = { success: true }

    switch (action) {
      case 'checkin': {
        console.log('Processing daily check-in')
        
        const lastCountedDateField = streakType === 'mining' 
          ? 'mining_streak_last_counted_date' 
          : 'impact_streak_last_counted_date'
        const currentStreakField = streakType === 'mining'
          ? 'current_streak_days'
          : 'impact_streak_current'
        
        const lastCountedDate = streakData[lastCountedDateField]
        
        // Determine which day this check-in counts for
        let countForDate = todayLocal
        let eventSource: 'checkin' | 'grace_window' = 'checkin'
        
        // Check if in grace window and should count for yesterday
        if (inGraceWindow && lastCountedDate !== yesterdayLocal && lastCountedDate !== todayLocal) {
          countForDate = yesterdayLocal
          eventSource = 'grace_window'
          console.log(`Grace window: counting for yesterday (${yesterdayLocal})`)
        }
        
        // Check if already counted for this date
        if (lastCountedDate === countForDate) {
          console.log('Already checked in for this date')

          const existingStreak = Number(streakData[currentStreakField] || 0)

          // Repair edge-case: date is marked but streak is still 0
          // (e.g. recovery used before any real streak started)
          if (existingStreak < 1) {
            const repairedStreak = 1

            const repairUpdate: Record<string, unknown> = {
              [currentStreakField]: repairedStreak,
              last_activity_at: new Date().toISOString(),
              streak_status: 'full',
              updated_at: new Date().toISOString(),
            }

            if (streakType === 'mining') {
              repairUpdate.mining_streak_best = Math.max(streakData.mining_streak_best || 0, repairedStreak)
            } else {
              repairUpdate.impact_streak_best = Math.max(streakData.impact_streak_best || 0, repairedStreak)
            }

            const { error: repairError } = await supabaseAdmin
              .from('user_streaks')
              .update(repairUpdate)
              .eq('user_id', userId)

            if (repairError) {
              console.error('Error repairing streak:', repairError)
            } else {
              // Keep local copy consistent for response
              streakData[currentStreakField] = repairedStreak
              if (streakType === 'mining') {
                streakData.mining_streak_best = Math.max(streakData.mining_streak_best || 0, repairedStreak)
              } else {
                streakData.impact_streak_best = Math.max(streakData.impact_streak_best || 0, repairedStreak)
              }
            }
          }

          const miningStreak = Number(streakData.current_streak_days || 0)
          const impactStreak = Number(streakData.impact_streak_current || 0)
          const { milestone, daysTo } = getNextMilestone(miningStreak)

          response = {
            success: true,
            streak: {
              miningStreak,
              miningStreakBest: Math.max(streakData.mining_streak_best || 0, miningStreak),
              impactStreak,
              impactStreakBest: Math.max(streakData.impact_streak_best || 0, impactStreak),
              streakStatus: 'full',
              freezesAvailable: streakData.streak_freezes_available || 0,
              nextMilestone: milestone,
              daysToNextMilestone: daysTo,
              currentBoost: getStreakBoost(miningStreak),
              canRecover: false
            },
            message: existingStreak < 1 ? '🔥 Streak started!' : 'Already checked in today'
          }
          break
        }
        
        // Calculate streak status
        const status = calculateStreakStatus(lastCountedDate, userTimezone)
        let newStreak = streakData[currentStreakField] || 0
        
        if (status === 'broken') {
          // Check if can use freeze
          if (streakData.streak_freezes_available > 0) {
            console.log('Using streak freeze')
            // Use freeze - streak stays same, decrement freeze count
            await supabaseAdmin
              .from('user_streaks')
              .update({
                streak_freezes_available: streakData.streak_freezes_available - 1,
                [lastCountedDateField]: countForDate,
                last_activity_at: new Date().toISOString(),
                streak_status: 'full',
                updated_at: new Date().toISOString()
              })
              .eq('user_id', userId)
            
            // Log freeze consumption
            await supabaseAdmin
              .from('streak_events')
              .insert({
                user_id: userId,
                streak_type: streakType,
                event_date: countForDate,
                event_source: 'freeze_consumed',
                meta: { previous_streak: newStreak }
              })
            
            const { milestone, daysTo } = getNextMilestone(newStreak)
            response = {
              success: true,
              streak: {
                miningStreak: streakType === 'mining' ? newStreak : streakData.current_streak_days,
                miningStreakBest: streakData.mining_streak_best,
                impactStreak: streakType === 'impact' ? newStreak : (streakData.impact_streak_current || 0),
                impactStreakBest: streakData.impact_streak_best || 0,
                streakStatus: 'full',
                freezesAvailable: streakData.streak_freezes_available - 1,
                nextMilestone: milestone,
                daysToNextMilestone: daysTo,
                currentBoost: getStreakBoost(newStreak),
                canRecover: false
              },
              message: '🧊 Streak freeze used! Your streak is protected.'
            }
            break
          }
          
          // Streak is broken and no freeze - reset to 1
          newStreak = 1
          console.log('Streak broken, resetting to 1')
        } else {
          // Continue or start streak
          newStreak += 1
          console.log(`Streak incremented to ${newStreak}`)
        }
        
        // Update streak record
        const updateData: Record<string, unknown> = {
          [currentStreakField]: newStreak,
          [lastCountedDateField]: countForDate,
          last_activity_at: new Date().toISOString(),
          streak_status: 'full',
          updated_at: new Date().toISOString()
        }
        
        // Update best if needed
        if (streakType === 'mining' && newStreak > (streakData.mining_streak_best || 0)) {
          updateData.mining_streak_best = newStreak
        } else if (streakType === 'impact' && newStreak > (streakData.impact_streak_best || 0)) {
          updateData.impact_streak_best = newStreak
        }
        
        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update(updateData)
          .eq('user_id', userId)
        
        if (updateError) {
          console.error('Error updating streak:', updateError)
          response = { success: false, error: 'Failed to update streak' }
          break
        }
        
        // Log the check-in event (ignore if already exists for this date)
        await supabaseAdmin
          .from('streak_events')
          .upsert({
            user_id: userId,
            streak_type: streakType,
            event_date: countForDate,
            event_source: eventSource,
            meta: { new_streak: newStreak }
          }, { onConflict: 'user_id,streak_type,event_date', ignoreDuplicates: true })
        
        const { milestone, daysTo } = getNextMilestone(newStreak)
        const isMilestone = MILESTONES.includes(newStreak)
        
        response = {
          success: true,
          streak: {
            miningStreak: streakType === 'mining' ? newStreak : streakData.current_streak_days,
            miningStreakBest: Math.max(streakData.mining_streak_best || 0, streakType === 'mining' ? newStreak : 0),
            impactStreak: streakType === 'impact' ? newStreak : (streakData.impact_streak_current || 0),
            impactStreakBest: Math.max(streakData.impact_streak_best || 0, streakType === 'impact' ? newStreak : 0),
            streakStatus: 'full',
            freezesAvailable: streakData.streak_freezes_available || 0,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(newStreak),
            canRecover: false
          },
          message: isMilestone 
            ? `🎉 ${newStreak}-day milestone reached! +${(getStreakBoost(newStreak) * 100).toFixed(0)}% boost unlocked!`
            : `🔥 ${newStreak}-day streak! ${daysTo} days to next milestone.`
        }
        break
      }
      
      case 'complete_gig': {
        console.log('Processing gig completion for impact streak')
        // Similar logic to checkin but for impact streak
        const lastCountedDate = streakData.impact_streak_last_counted_date
        
        if (lastCountedDate === todayLocal) {
          console.log('Already counted impact action today')
          response = {
            success: true,
            message: 'Impact action already counted today'
          }
          break
        }
        
        const status = calculateStreakStatus(lastCountedDate, userTimezone)
        let newStreak = streakData.impact_streak_current || 0
        
        if (status === 'broken') {
          newStreak = 1
        } else {
          newStreak += 1
        }
        
        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            impact_streak_current: newStreak,
            impact_streak_last_counted_date: todayLocal,
            impact_streak_best: Math.max(newStreak, streakData.impact_streak_best || 0),
            last_activity_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
        
        if (updateError) {
          response = { success: false, error: 'Failed to update impact streak' }
          break
        }
        
        await supabaseAdmin
          .from('streak_events')
          .insert({
            user_id: userId,
            streak_type: 'impact',
            event_date: todayLocal,
            event_source: 'gig',
            meta: { new_streak: newStreak }
          })
        
        response = {
          success: true,
          message: `Impact streak: ${newStreak} days!`
        }
        break
      }
      
      case 'recover': {
        console.log('Processing streak recovery')
        
        // Check recovery cooldown
        const lastRecovery = streakData.last_recovery_used_at
        if (lastRecovery) {
          const daysSinceRecovery = (Date.now() - new Date(lastRecovery).getTime()) / (1000 * 60 * 60 * 24)
          if (daysSinceRecovery < RECOVERY_COOLDOWN_DAYS) {
            response = {
              success: false,
              error: `Recovery available in ${Math.ceil(RECOVERY_COOLDOWN_DAYS - daysSinceRecovery)} days`
            }
            break
          }
        }
        
        // Check if within recovery window (12 hours of breaking)
        const lastActivity = new Date(streakData.last_activity_at)
        const hoursSinceActivity = (Date.now() - lastActivity.getTime()) / (1000 * 60 * 60)
        
        // Calculate the status
        const lastCountedDateField = streakType === 'mining' 
          ? 'mining_streak_last_counted_date' 
          : 'impact_streak_last_counted_date'
        const status = calculateStreakStatus(streakData[lastCountedDateField], userTimezone)
        
        if (status !== 'broken') {
          response = {
            success: false,
            error: 'Streak is not broken, no recovery needed'
          }
          break
        }
        
        // Get the streak value before it would reset
        const currentStreakField = streakType === 'mining' ? 'current_streak_days' : 'impact_streak_current'
        const previousStreak = Number(streakData[currentStreakField] || 0)

        if (previousStreak < 1) {
          response = {
            success: false,
            error: 'No previous streak to recover'
          }
          break
        }
        
        // Recovery restores the streak
        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            [lastCountedDateField]: todayLocal,
            last_recovery_used_at: new Date().toISOString(),
            total_restorations: (streakData.total_restorations || 0) + 1,
            streak_status: 'full',
            last_activity_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
        
        if (updateError) {
          response = { success: false, error: 'Failed to recover streak' }
          break
        }
        
        await supabaseAdmin
          .from('streak_events')
          .insert({
            user_id: userId,
            streak_type: streakType,
            event_date: todayLocal,
            event_source: 'recovery',
            meta: { recovered_streak: previousStreak }
          })
        
        const { milestone, daysTo } = getNextMilestone(previousStreak)
        
        response = {
          success: true,
          streak: {
            miningStreak: streakData.current_streak_days,
            miningStreakBest: streakData.mining_streak_best,
            impactStreak: streakData.impact_streak_current || 0,
            impactStreakBest: streakData.impact_streak_best || 0,
            streakStatus: 'full',
            freezesAvailable: streakData.streak_freezes_available || 0,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(previousStreak),
            canRecover: false
          },
          message: `🔄 Streak recovered! Your ${previousStreak}-day streak is back.`
        }
        break
      }
      
      case 'earn_freeze': {
        console.log('Processing freeze earn')
        
        if ((streakData.streak_freezes_available || 0) >= MAX_FREEZES) {
          response = {
            success: false,
            error: `Maximum ${MAX_FREEZES} freezes already stored`
          }
          break
        }
        
        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            streak_freezes_available: (streakData.streak_freezes_available || 0) + 1,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
        
        if (updateError) {
          response = { success: false, error: 'Failed to add freeze' }
          break
        }
        
        response = {
          success: true,
          message: `🧊 Streak freeze earned! (${(streakData.streak_freezes_available || 0) + 1}/${MAX_FREEZES})`
        }
        break
      }
      
      case 'update_timezone': {
        console.log('Processing timezone update')
        
        if (!requestTimezone) {
          response = { success: false, error: 'Timezone required' }
          break
        }
        
        // Check if can change timezone (30 day cooldown)
        const lastChange = streakData.timezone_last_changed_at
        if (lastChange) {
          const daysSinceChange = (Date.now() - new Date(lastChange).getTime()) / (1000 * 60 * 60 * 24)
          if (daysSinceChange < 30) {
            response = {
              success: false,
              error: `Timezone can be changed in ${Math.ceil(30 - daysSinceChange)} days`
            }
            break
          }
        }
        
        // Validate timezone
        try {
          Intl.DateTimeFormat('en-US', { timeZone: requestTimezone })
        } catch {
          response = { success: false, error: 'Invalid timezone' }
          break
        }
        
        const { error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            timezone: requestTimezone,
            timezone_last_changed_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
        
        // Also update profiles table
        await supabaseAdmin
          .from('profiles')
          .update({
            timezone: requestTimezone,
            timezone_last_changed_at: new Date().toISOString()
          })
          .eq('id', userId)
        
        if (updateError) {
          response = { success: false, error: 'Failed to update timezone' }
          break
        }
        
        response = {
          success: true,
          message: `Timezone updated to ${requestTimezone}`
        }
        break
      }
      
      case 'get_status':
      default: {
        console.log('Getting streak status')
        
        const miningStatus = calculateStreakStatus(
          streakData.mining_streak_last_counted_date,
          userTimezone
        )

        // Repair edge-case: user has a check-in recorded for today but streak is still 0
        if (miningStatus === 'full' && Number(streakData.current_streak_days || 0) < 1) {
          console.log('Repairing streak: last_counted_date is today but streak is 0')
          const repairedStreak = 1
          const { error: repairError } = await supabaseAdmin
            .from('user_streaks')
            .update({
              current_streak_days: repairedStreak,
              mining_streak_best: Math.max(streakData.mining_streak_best || 0, repairedStreak),
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId)

          if (repairError) {
            console.error('Error repairing streak on get_status:', repairError)
          } else {
            console.log('Streak repaired to 1')
            streakData.current_streak_days = repairedStreak
            streakData.mining_streak_best = Math.max(streakData.mining_streak_best || 0, repairedStreak)
          }
        }
        const lastRecovery = streakData.last_recovery_used_at
        let canRecover = miningStatus === 'broken'
        let recoveryExpiresIn: number | undefined
        
        if (lastRecovery) {
          const daysSinceRecovery = (Date.now() - new Date(lastRecovery).getTime()) / (1000 * 60 * 60 * 24)
          if (daysSinceRecovery < RECOVERY_COOLDOWN_DAYS) {
            canRecover = false
          }
        }
        
        if (canRecover && streakData.last_activity_at) {
          const hoursSinceActivity = (Date.now() - new Date(streakData.last_activity_at).getTime()) / (1000 * 60 * 60)
          recoveryExpiresIn = Math.max(0, RECOVERY_WINDOW_HOURS - hoursSinceActivity)
          if (recoveryExpiresIn <= 0) {
            canRecover = false
            recoveryExpiresIn = undefined
          }
        }
        
        const { milestone, daysTo } = getNextMilestone(streakData.current_streak_days || 0)
        
        response = {
          success: true,
          streak: {
            miningStreak: streakData.current_streak_days || 0,
            miningStreakBest: streakData.mining_streak_best || 0,
            impactStreak: streakData.impact_streak_current || 0,
            impactStreakBest: streakData.impact_streak_best || 0,
            streakStatus: miningStatus,
            freezesAvailable: streakData.streak_freezes_available || 0,
            nextMilestone: milestone,
            daysToNextMilestone: daysTo,
            currentBoost: getStreakBoost(streakData.current_streak_days || 0),
            canRecover,
            recoveryExpiresIn
          }
        }
        break
      }
    }

    console.log('Response:', JSON.stringify(response))
    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
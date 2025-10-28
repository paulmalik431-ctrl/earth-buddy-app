import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

console.log("Starting manage-streak function")

// Zod for input validation
const StreakRequestSchema = {
  action: (value: any) => ['watch_ad', 'restore_streak', 'get_status', 'complete_session', 'check_penalty'].includes(value),
  sessionId: (value: any) => !value || (typeof value === 'string' && value.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i))
}

interface StreakRequest {
  action: 'watch_ad' | 'restore_streak' | 'get_status' | 'complete_session' | 'check_penalty'
  sessionId?: string
}

interface StreakResponse {
  success: boolean
  streak?: {
    currentStreakDays: number
    streakStatus: 'full' | 'half_full' | 'half_dead' | 'dead'
    lastAdWatchedAt?: string
    totalRestorations: number
  }
  message?: string
  error?: string
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // SECURITY: Authenticate user from JWT token
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized - Missing Authorization header' }),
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
        JSON.stringify({ success: false, error: 'Unauthorized - Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // SECURITY: Use authenticated user ID, not from request body
    const userId = user.id
    console.log(`Authenticated user: ${userId}`)

    // Parse and validate request body
    const body = await req.json().catch(() => ({}))
    const { action, sessionId } = body

    // SECURITY: Validate input
    if (!StreakRequestSchema.action(action)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid action parameter' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (sessionId && !StreakRequestSchema.sessionId(sessionId)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid sessionId format - must be UUID' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Processing ${action} for authenticated user ${userId}`)

    // Use service role key for database operations
    const supabaseAdmin = createClient(
      SUPABASE_URL,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // First check if user has a streak record
    let { data: streakData, error: fetchError } = await supabaseAdmin
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (fetchError) {
      console.error('Error fetching streak:', fetchError)
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to fetch streak data' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create initial streak record if doesn't exist
    if (!streakData) {
      console.log('Creating initial streak record for user')
      const { data: newStreak, error: createError } = await supabaseAdmin
        .from('user_streaks')
        .insert({
          user_id: userId,
          current_streak_days: 365,
          streak_status: 'full',
          last_activity_at: new Date().toISOString()
        })
        .select()
        .single()

      if (createError) {
        console.error('Error creating streak:', createError)
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to create streak record' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      streakData = newStreak
    }

    let response: StreakResponse = { success: true }

    switch (action) {
      case 'watch_ad':
        console.log('Processing ad watch')
        const now = new Date().toISOString()
        let newStatus = streakData.streak_status

        // Update status based on current state and ad watching
        if (streakData.streak_status === 'dead') {
          // Cannot watch ads if streak is dead - must restore first
          response = {
            success: false,
            error: 'Streak is dead. Must restore before watching ads.'
          }
          break
        } else if (streakData.streak_status === 'half_dead') {
          newStatus = 'half_full'
        } else if (streakData.streak_status === 'half_full') {
          newStatus = 'full'
        }
        // If already full, stay full

        const { data: updatedStreak, error: updateError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            last_ad_watched_at: now,
            last_activity_at: now,
            streak_status: newStatus
          })
          .eq('user_id', userId)
          .select()
          .single()

        if (updateError) {
          console.error('Error updating streak:', updateError)
          response = { success: false, error: 'Failed to update streak' }
        } else {
          // Check if user reached 0 days and unlock seed capital
          if (updatedStreak.current_streak_days <= 0) {
            // Give $1,000 seed capital reward
            const { error: rewardError } = await supabaseAdmin
              .from('user_earnings')
              .insert({
                user_id: userId,
                amount_usd: 1000.00,
                source: 'streak_milestone',
                transaction_type: 'earn',
                status: 'completed'
              })

            if (!rewardError) {
              response = {
                success: true,
                streak: {
                  currentStreakDays: 0,
                  streakStatus: updatedStreak.streak_status,
                  lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                  totalRestorations: updatedStreak.total_restorations
                },
                message: `🎉 Congratulations! 365-day journey completed! $1,000 seed capital unlocked!`
              }
            } else {
              console.error('Error awarding seed capital:', rewardError)
              response = {
                success: true,
                streak: {
                  currentStreakDays: updatedStreak.current_streak_days,
                  streakStatus: updatedStreak.streak_status,
                  lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                  totalRestorations: updatedStreak.total_restorations
                },
                message: `Streak updated to ${newStatus}. Contact support for seed capital reward.`
              }
            }
          } else {
            response = {
              success: true,
              streak: {
                currentStreakDays: updatedStreak.current_streak_days,
                streakStatus: updatedStreak.streak_status,
                lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                totalRestorations: updatedStreak.total_restorations
              },
              message: `Streak updated to ${newStatus}`
            }
          }
        }
        break

      case 'restore_streak':
        console.log('Processing streak restoration')
        if (streakData.streak_status !== 'dead') {
          response = {
            success: false,
            error: 'Streak is not dead. Cannot restore.'
          }
          break
        }

        // Calculate penalty days based on restoration count
        let penaltyDays: number
        const restorationCount = streakData.total_restorations
        
        if (restorationCount < 3) {
          penaltyDays = 2  // First 3 restores: add 2 days
        } else if (restorationCount < 5) {
          penaltyDays = 5  // 4th and 5th restore: add 5 days
        } else {
          penaltyDays = 10 // Beyond 5 restores: add 10 days
        }
        
        // Add penalty days but cap at 365 maximum
        const newStreakDays = Math.min(365, streakData.current_streak_days + penaltyDays)
        
        const { data: restoredStreak, error: restoreError } = await supabaseAdmin
          .from('user_streaks')
          .update({
            current_streak_days: newStreakDays,
            streak_status: 'half_full',
            last_activity_at: new Date().toISOString(),
            total_restorations: streakData.total_restorations + 1
          })
          .eq('user_id', userId)
          .select()
          .single()

        if (restoreError) {
          console.error('Error restoring streak:', restoreError)
          response = { success: false, error: 'Failed to restore streak' }
        } else {
          response = {
            success: true,
            streak: {
              currentStreakDays: restoredStreak.current_streak_days,
              streakStatus: restoredStreak.streak_status,
              lastAdWatchedAt: restoredStreak.last_ad_watched_at,
              totalRestorations: restoredStreak.total_restorations
            },
            message: `Streak restored! ${penaltyDays} days added as penalty. Days remaining: ${newStreakDays}`
          }
        }
        break

      case 'complete_session':
        console.log('Processing session completion')
        if (!sessionId) {
          response = { success: false, error: 'Session ID required for completion action' }
          break
        }

        // Verify the session belongs to the user and check if it was successful (24+ hours)
        const { data: sessionData, error: sessionError } = await supabaseAdmin
          .from('mining_sessions')
          .select('*')
          .eq('id', sessionId)
          .eq('user_id', userId)
          .single()

        if (sessionError || !sessionData) {
          response = { success: false, error: 'Session not found or unauthorized' }
          break
        }

        // Check if session ran for at least 24 hours
        const sessionStart = new Date(sessionData.started_at)
        const sessionEnd = sessionData.finished_at ? new Date(sessionData.finished_at) : new Date()
        const sessionDuration = sessionEnd.getTime() - sessionStart.getTime()
        const hours24InMs = 24 * 60 * 60 * 1000

        if (sessionDuration >= hours24InMs) {
          // Successful 24-hour session - deduct 1 day from countdown
          const newDays = Math.max(0, streakData.current_streak_days - 1)
          
          const { data: updatedStreak, error: updateError } = await supabaseAdmin
            .from('user_streaks')
            .update({
              current_streak_days: newDays,
              last_activity_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('user_id', userId)
            .select()
            .single()

          if (updateError) {
            console.error('Error updating streak for session completion:', updateError)
            response = { success: false, error: 'Failed to update streak' }
          } else {
            // Check if user reached 0 days and unlock seed capital
            if (newDays <= 0) {
              const { error: rewardError } = await supabaseAdmin
                .from('user_earnings')
                .insert({
                  user_id: userId,
                  amount_usd: 1000.00,
                  source: 'streak_milestone',
                  transaction_type: 'earn',
                  status: 'completed'
                })

              if (!rewardError) {
                response = {
                  success: true,
                  streak: {
                    currentStreakDays: 0,
                    streakStatus: updatedStreak.streak_status,
                    lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                    totalRestorations: updatedStreak.total_restorations
                  },
                  message: `🎉 CONGRATULATIONS! 365-day journey completed! $1,000 seed capital unlocked for entrepreneurship!`
                }
              } else {
                console.error('Error awarding seed capital:', rewardError)
                response = {
                  success: true,
                  streak: {
                    currentStreakDays: newDays,
                    streakStatus: updatedStreak.streak_status,
                    lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                    totalRestorations: updatedStreak.total_restorations
                  },
                  message: `Session completed! ${newDays} days remaining. Contact support for seed capital reward.`
                }
              }
            } else {
              // Update last_session_ended_at for penalty tracking
              await supabaseAdmin
                .from('user_streaks')
                .update({
                  last_session_ended_at: new Date().toISOString()
                })
                .eq('user_id', userId)

              response = {
                success: true,
                streak: {
                  currentStreakDays: newDays,
                  streakStatus: updatedStreak.streak_status,
                  lastAdWatchedAt: updatedStreak.last_ad_watched_at,
                  totalRestorations: updatedStreak.total_restorations
                },
                message: `🎯 Successful 24-hour session! ${newDays} days remaining. Start next session within 24 hours to avoid +3 day penalty.`
              }
            }
          }
        } else {
          response = {
            success: false,
            error: 'Session must run for at least 24 hours to count toward streak progress'
          }
        }
        break

      case 'check_penalty':
        console.log('Checking for missed session penalty')
        // Check if user missed the 24-hour window after their last session
        if (streakData.last_session_ended_at) {
          const lastSessionEnd = new Date(streakData.last_session_ended_at)
          const now = new Date()
          const hoursSinceLastSession = (now.getTime() - lastSessionEnd.getTime()) / (1000 * 60 * 60)
          
          // If more than 24 hours have passed since last session ended, apply penalty
          if (hoursSinceLastSession > 24) {
            const penaltyDays = 3
            const newDays = Math.min(365, streakData.current_streak_days + penaltyDays)
            
            const { data: penalizedStreak, error: penaltyError } = await supabaseAdmin
              .from('user_streaks')
              .update({
                current_streak_days: newDays,
                streak_status: 'half_dead',
                last_activity_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('user_id', userId)
              .select()
              .single()
            
            if (penaltyError) {
              console.error('Error applying penalty:', penaltyError)
              response = { success: false, error: 'Failed to apply penalty' }
            } else {
              response = {
                success: true,
                streak: {
                  currentStreakDays: penalizedStreak.current_streak_days,
                  streakStatus: penalizedStreak.streak_status,
                  lastAdWatchedAt: penalizedStreak.last_ad_watched_at,
                  totalRestorations: penalizedStreak.total_restorations
                },
                message: `⚠️ Missed 24-hour window! +${penaltyDays} days penalty applied. ${newDays} days remaining.`
              }
            }
          } else {
            response = {
              success: true,
              streak: {
                currentStreakDays: streakData.current_streak_days,
                streakStatus: streakData.streak_status,
                lastAdWatchedAt: streakData.last_ad_watched_at,
                totalRestorations: streakData.total_restorations
              },
              message: `You have ${Math.floor(24 - hoursSinceLastSession)} hours remaining to start your next session`
            }
          }
        } else {
          response = {
            success: true,
            streak: {
              currentStreakDays: streakData.current_streak_days,
              streakStatus: streakData.streak_status,
              lastAdWatchedAt: streakData.last_ad_watched_at,
              totalRestorations: streakData.total_restorations
            }
          }
        }
        break

      case 'get_status':
        console.log('Getting streak status')
        // Run streak decay check first
        await supabaseAdmin.rpc('check_streak_decay')
        
        // Fetch updated status
        const { data: currentStreak, error: statusError } = await supabaseAdmin
          .from('user_streaks')
          .select('*')
          .eq('user_id', userId)
          .single()

        if (statusError) {
          console.error('Error getting status:', statusError)
          response = { success: false, error: 'Failed to get streak status' }
        } else {
          response = {
            success: true,
            streak: {
              currentStreakDays: currentStreak.current_streak_days,
              streakStatus: currentStreak.streak_status,
              lastAdWatchedAt: currentStreak.last_ad_watched_at,
              totalRestorations: currentStreak.total_restorations
            }
          }
        }
        break

      default:
        response = { success: false, error: 'Invalid action' }
    }

    console.log('Returning response:', response)
    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
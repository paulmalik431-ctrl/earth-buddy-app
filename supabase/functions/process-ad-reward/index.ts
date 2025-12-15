import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'

console.log("Starting process-ad-reward function")

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

// Input validation schema
const AdRewardRequestSchema = z.object({
  action: z.enum(['watch_ad', 'get_balance', 'withdraw']),
  projectId: z.string().uuid().optional(),
  withdrawalMethod: z.string().max(50).optional(),
  withdrawalDetails: z.any().optional()
})

interface AdRewardRequest {
  action: 'watch_ad' | 'get_balance' | 'withdraw'
  projectId?: string
  withdrawalMethod?: string
  withdrawalDetails?: any
}

interface AdRewardResponse {
  success: boolean
  balance?: {
    available: number
    totalEarned: number
    totalWithdrawn: number
  }
  earnings?: {
    amount: number
    projectId?: string
  }
  boost?: {
    multiplier: number
    expiresAt: string
    durationMinutes: number
  }
  cooldown?: {
    active: boolean
    remainingSeconds: number
    nextAvailableAt: string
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
    // Verify authentication
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.error('Missing Authorization header')
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized - Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Extract token properly
    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader
    
    // Get authenticated user using the token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      console.error('Authentication error:', authError)
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    
    console.log(`Processing request for authenticated user: ${user.id}`)

    const userId = user.id
    
    // Validate input
    let requestBody
    try {
      const rawBody = await req.json()
      requestBody = AdRewardRequestSchema.parse(rawBody)
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('Validation error:', error.errors)
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: 'Invalid request parameters',
            details: error.errors 
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      throw error
    }
    
    const { action, projectId, withdrawalMethod, withdrawalDetails } = requestBody
    console.log(`Processing ${action} for authenticated user ${userId}`)

    let response: AdRewardResponse = { success: true }

    switch (action) {
      case 'watch_ad':
        console.log('Processing ad watch reward with cooldown check')
        
        // Check for cooldown (10 minutes)
        const { data: recentAds, error: historyError } = await supabase
          .from('ad_support_history')
          .select('watched_at')
          .eq('user_id', userId)
          .order('watched_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (historyError) {
          console.error('Error checking ad history:', historyError)
        }

        if (recentAds) {
          const lastWatchTime = new Date(recentAds.watched_at).getTime()
          const now = Date.now()
          const cooldownMs = 10 * 60 * 1000 // 10 minutes
          const timeSinceLastAd = now - lastWatchTime

          if (timeSinceLastAd < cooldownMs) {
            const remainingSeconds = Math.ceil((cooldownMs - timeSinceLastAd) / 1000)
            const nextAvailableAt = new Date(lastWatchTime + cooldownMs).toISOString()
            
            response = {
              success: false,
              error: 'Please wait before watching another support ad',
              cooldown: {
                active: true,
                remainingSeconds,
                nextAvailableAt
              }
            }
            break
          }
        }
        
        // Award 0.01 E-coin bonus
        const ecoinBonus = 0.01
        
        // Update eco_balances (increment, not upsert with fixed value)
        const { data: currentEcoBalance } = await supabase
          .from('eco_balances')
          .select('balance_points, lifetime_points')
          .eq('user_id', userId)
          .maybeSingle()

        const newBalance = (currentEcoBalance?.balance_points || 0) + ecoinBonus
        const newLifetime = (currentEcoBalance?.lifetime_points || 0) + ecoinBonus

        const { error: ecoBalanceError } = await supabase
          .from('eco_balances')
          .upsert({
            user_id: userId,
            balance_points: newBalance,
            lifetime_points: newLifetime,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id'
          })

        if (ecoBalanceError) {
          console.error('Error updating eco balance:', ecoBalanceError)
          // Continue even if balance update fails
        }

        // Create speed boost (+0.1x for 30 minutes)
        const boostValue = 0.1 // 10% boost
        const boostDurationMinutes = 30
        const expiresAt = new Date(Date.now() + boostDurationMinutes * 60 * 1000).toISOString()

        const { error: boostError } = await supabase
          .from('boosts')
          .insert({
            user_id: userId,
            type: 'ad_support',
            value: boostValue,
            expires_at: expiresAt
          })

        if (boostError) {
          console.error('Error creating boost:', boostError)
        }

        // Record in ad support history
        const { error: adHistoryError } = await supabase
          .from('ad_support_history')
          .insert({
            user_id: userId,
            project_id: projectId,
            reward_amount_ecoin: ecoinBonus,
            boost_created: !boostError,
            watched_at: new Date().toISOString()
          })

        if (adHistoryError) {
          console.error('Error recording ad history:', adHistoryError)
        }

        // Log transaction
        await supabase
          .from('transactions')
          .insert({
            user_id: userId,
            amount: ecoinBonus,
            type: 'support',
            description: projectId ? `Supported project ${projectId}` : 'Support ad watched'
          })

        // Also award $0.01 USD (keep existing USD reward system)
        await supabase
          .from('user_earnings')
          .insert({
            user_id: userId,
            amount_usd: 0.01,
            source: projectId ? 'project_support' : 'ad_watch',
            project_id: projectId,
            transaction_type: 'earn',
            status: 'completed'
          })

        response = {
          success: true,
          earnings: {
            amount: ecoinBonus,
            projectId: projectId
          },
          boost: {
            multiplier: boostValue,
            expiresAt: expiresAt,
            durationMinutes: boostDurationMinutes
          },
          cooldown: {
            active: false,
            remainingSeconds: 0,
            nextAvailableAt: new Date(Date.now() + 10 * 60 * 1000).toISOString()
          },
          message: `Earned ${ecoinBonus} E-coin + ${boostValue}x speed boost for ${boostDurationMinutes} minutes!`
        }
        break

      case 'get_balance':
        console.log('Getting user balance')
        
        const { data: balanceData, error: balanceFetchError } = await supabase
          .from('user_usd_balances')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle()

        if (balanceFetchError) {
          console.error('Error fetching balance:', balanceFetchError)
          response = { success: false, error: 'Failed to fetch balance' }
        } else {
          response = {
            success: true,
            balance: {
              available: Number(balanceData?.available_balance || 0),
              totalEarned: Number(balanceData?.total_earned || 0),
              totalWithdrawn: Number(balanceData?.total_withdrawn || 0)
            }
          }
        }
        break

      case 'withdraw':
        console.log('Processing withdrawal request')
        
        // Check for existing pending withdrawal to prevent race conditions
        const { data: pendingWithdrawal, error: pendingCheckError } = await supabase
          .from('user_earnings')
          .select('id')
          .eq('user_id', userId)
          .eq('transaction_type', 'withdraw')
          .eq('status', 'pending')
          .maybeSingle()

        if (pendingCheckError) {
          console.error('Error checking pending withdrawals:', pendingCheckError)
          response = { success: false, error: 'Failed to verify withdrawal status' }
          break
        }

        if (pendingWithdrawal) {
          response = {
            success: false,
            error: 'You already have a pending withdrawal request. Please wait for it to be processed.'
          }
          break
        }

        // Get current balance
        const { data: withdrawalBalance, error: balanceCheckError } = await supabase
          .from('user_usd_balances')
          .select('available_balance')
          .eq('user_id', userId)
          .single()

        if (balanceCheckError) {
          console.error('Error checking balance:', balanceCheckError)
          response = { success: false, error: 'Failed to check balance' }
          break
        }

        const availableBalance = Number(withdrawalBalance.available_balance)
        const minWithdrawal = 5.00 // Minimum $5 withdrawal

        if (availableBalance < minWithdrawal) {
          response = {
            success: false,
            error: `Minimum withdrawal amount is $${minWithdrawal.toFixed(2)}. Your balance: $${availableBalance.toFixed(2)}`
          }
          break
        }

        // Record withdrawal transaction
        const { data: withdrawalData, error: withdrawalError } = await supabase
          .from('user_earnings')
          .insert({
            user_id: userId,
            amount_usd: availableBalance,
            source: 'ad_watch',
            transaction_type: 'withdraw',
            status: 'pending'
          })
          .select()
          .single()

        if (withdrawalError) {
          console.error('Error recording withdrawal:', withdrawalError)
          response = { success: false, error: 'Failed to process withdrawal' }
        } else {
          // Update withdrawal method in balance record
          await supabase
            .from('user_usd_balances')
            .update({
              withdrawal_method: withdrawalMethod,
              withdrawal_details: withdrawalDetails
            })
            .eq('user_id', userId)

          response = {
            success: true,
            message: `Withdrawal request for $${availableBalance.toFixed(2)} submitted successfully. Processing may take 3-5 business days.`,
            balance: {
              available: 0,
              totalEarned: Number(withdrawalBalance.available_balance),
              totalWithdrawn: availableBalance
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
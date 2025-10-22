import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

console.log("Starting process-ad-reward function")

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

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
    const { action, projectId, withdrawalMethod, withdrawalDetails }: AdRewardRequest = await req.json()
    console.log(`Processing ${action} for authenticated user ${userId}`)

    let response: AdRewardResponse = { success: true }

    switch (action) {
      case 'watch_ad':
        console.log('Processing ad watch reward')
        
        // Award $0.01 for watching ad
        const adReward = 0.01
        
        const { data: earningData, error: earningError } = await supabase
          .from('user_earnings')
          .insert({
            user_id: userId,
            amount_usd: adReward,
            source: projectId ? 'project_support' : 'ad_watch',
            project_id: projectId,
            transaction_type: 'earn',
            status: 'completed'
          })
          .select()
          .single()

        if (earningError) {
          console.error('Error recording earning:', earningError)
          response = { success: false, error: 'Failed to record earning' }
        } else {
          response = {
            success: true,
            earnings: {
              amount: adReward,
              projectId: projectId
            },
            message: projectId 
              ? `Earned $${adReward.toFixed(2)} for supporting project!`
              : `Earned $${adReward.toFixed(2)} for watching ad!`
          }
        }
        break

      case 'get_balance':
        console.log('Getting user balance')
        
        const { data: balanceData, error: balanceError } = await supabase
          .from('user_usd_balances')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle()

        if (balanceError) {
          console.error('Error fetching balance:', balanceError)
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
        
        // Get current balance
        const { data: currentBalance, error: balanceCheckError } = await supabase
          .from('user_usd_balances')
          .select('available_balance')
          .eq('user_id', userId)
          .single()

        if (balanceCheckError) {
          console.error('Error checking balance:', balanceCheckError)
          response = { success: false, error: 'Failed to check balance' }
          break
        }

        const availableBalance = Number(currentBalance.available_balance)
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
              totalEarned: Number(currentBalance.available_balance),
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
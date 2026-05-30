import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? ''
)


// Input validation schema with range checks
const CarbonCalculationSchema = z.object({
  transport_miles: z.number().min(0).max(3),
  flights: z.number().min(0).max(3),
  fuel: z.number().min(0).max(2),
  diet: z.number().min(0).max(3),
  shopping: z.number().min(0).max(3),
  household: z.number().min(0).max(3),
  renewables: z.number().min(0).max(1)
})

interface CarbonCalculationRequest {
  transport_miles: number;
  flights: number;
  fuel: number;
  diet: number;
  shopping: number;
  household: number;
  renewables: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Require authentication
    const authHeader = req.headers.get('Authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate input
    let validatedInput
    try {
      const rawBody = await req.json()
      validatedInput = CarbonCalculationSchema.parse(rawBody)
    } catch (error) {
      if (error instanceof z.ZodError) {
        return new Response(
          JSON.stringify({ 
            error: 'Invalid request parameters',
            details: error.errors 
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      throw error
    }
    
    const { transport_miles, flights, fuel, diet, shopping, household, renewables } = validatedInput

    // Enhanced carbon footprint calculation based on EPA and IPCC guidelines
    let carbonFootprint = 0;

    // Transportation (kg CO2 per year)
    // Values: 0 = walk/remote, 1 = public transport, 2 = car, 3 = carpool
    const transportEmissions = transport_miles === 0 ? 500 : // Walk/bike/remote
                              transport_miles === 1 ? 1500 : // Public transport
                              transport_miles === 2 ? 3500 : // Personal car
                              2000; // Carpool
    carbonFootprint += transportEmissions;

    // Flights (kg CO2 per year)
    // Values: 0 = never, 1 = rarely, 2 = sometimes, 3 = often
    const flightEmissions = flights === 0 ? 0 : 
                           flights === 1 ? 800 : // Rarely (1-2 flights)
                           flights === 2 ? 2500 : // Sometimes (3-5 flights)
                           5000; // Often (6+ flights)
    carbonFootprint += flightEmissions;

    // Fuel type (kg CO2 per year)
    // Values: 0 = renewable, 0.5 = efficient, 1 = standard, 2 = high consumption
    const fuelEmissions = fuel === 0 ? 200 : // Renewable energy
                         fuel === 0.5 ? 800 : // Energy efficient
                         fuel === 1 ? 1500 : // Standard consumption
                         2500; // High consumption
    carbonFootprint += fuelEmissions;

    // Diet (kg CO2 per year)
    // Values: 0 = never meat, 1 = rarely, 2 = sometimes, 3 = often
    const dietEmissions = diet === 0 ? 1000 : // Plant-based
                         diet === 1 ? 1800 : // Rarely meat
                         diet === 2 ? 2500 : // Sometimes meat
                         3500; // Often meat
    carbonFootprint += dietEmissions;

    // Shopping (kg CO2 per year)
    // Values: 0 = local, 1 = conscious, 2 = standard, 3 = frequent
    const shoppingEmissions = shopping === 0 ? 400 : // Local/sustainable
                             shopping === 1 ? 1000 : // Conscious consumer
                             shopping === 2 ? 2000 : // Standard shopping
                             3500; // Frequent shopper
    carbonFootprint += shoppingEmissions;

    // Household size impact (lower per-capita for larger households)
    const householdMultiplier = household === 3 ? 1.0 : // Just me
                               household === 2 ? 0.8 : // Two people
                               household === 1 ? 0.6 : // Three people
                               0.5; // Four or more people
    const householdBaseEmissions = 2000; // Base household emissions
    carbonFootprint += householdBaseEmissions * householdMultiplier;

    // Renewable energy impact
    const renewableReduction = renewables === 0 ? 0.7 : // Yes (30% reduction)
                              renewables === 1 ? 0.9 : // Not sure (10% reduction)
                              1.0; // Not yet (no reduction)
    carbonFootprint *= renewableReduction;

    // Convert to tons and ensure minimum
    const carbonFootprintTons = Math.max(carbonFootprint / 1000, 2.5);

    return new Response(
      JSON.stringify({ 
        carbonFootprint: Number(carbonFootprintTons.toFixed(2)),
        breakdown: {
          transport: Number((transportEmissions / 1000).toFixed(2)),
          flights: Number((flightEmissions / 1000).toFixed(2)),
          fuel: Number((fuelEmissions / 1000).toFixed(2)),
          diet: Number((dietEmissions / 1000).toFixed(2)),
          shopping: Number((shoppingEmissions / 1000).toFixed(2)),
          household: Number((householdBaseEmissions * householdMultiplier / 1000).toFixed(2)),
          renewableReduction: Number(((1 - renewableReduction) * 100).toFixed(1))
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('[calculate-carbon-footprint] Error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})
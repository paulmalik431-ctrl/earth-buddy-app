import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
    const { transport_miles, flights, fuel, diet, shopping, household, renewables }: CarbonCalculationRequest = await req.json()

    // Enhanced carbon footprint calculation based on EPA and IPCC guidelines
    let carbonFootprint = 0;

    // Transportation (kg CO2 per year)
    // 0.2 kg CO2 per km for average car
    const transportEmissions = transport_miles * 1000 * 0.2; // Convert to km and multiply by emission factor
    carbonFootprint += transportEmissions;

    // Flights (kg CO2 per year)
    // Short-haul: ~0.25 kg CO2/km, Medium-haul: ~0.15 kg CO2/km, Long-haul: ~0.18 kg CO2/km
    const flightEmissions = flights === 0 ? 0 : 
                           flights === 1 ? 1000 : // Occasional (1000 kg CO2)
                           flights === 2 ? 3000 : 2500; // Regular or custom
    carbonFootprint += flightEmissions;

    // Fuel type impact (multiplier for transport)
    const fuelMultiplier = fuel === 0 ? 0.1 : // Electric green
                          fuel === 1 ? 0.8 : // Natural gas/unknown
                          1.2; // Gasoline/Diesel/Hybrid
    carbonFootprint *= fuelMultiplier;

    // Diet (kg CO2 per year)
    const dietEmissions = diet === 0 ? 1000 : // Vegan
                         diet === 1 ? 1500 : // Vegetarian
                         diet === 2 ? 2200 : // Occasional meat
                         3300; // Regular meat
    carbonFootprint += dietEmissions;

    // Shopping (kg CO2 per year)
    const shoppingEmissions = shopping === 0 ? 500 : // Rarely
                             shopping === 1 ? 1200 : // Average
                             shopping === 2 ? 2500 : // Shopper
                             4000; // Luxury shopper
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
          transport: Number((transportEmissions * fuelMultiplier / 1000).toFixed(2)),
          flights: Number((flightEmissions / 1000).toFixed(2)),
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
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
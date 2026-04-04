
-- Fuel subsidy rates by country
CREATE TABLE IF NOT EXISTS public.fuel_subsidy_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL UNIQUE,
  country_name text NOT NULL,
  fuel_price_usd numeric NOT NULL DEFAULT 1.50,
  subsidy_percent numeric NOT NULL DEFAULT 25,
  ecoin_per_liter numeric NOT NULL DEFAULT 1.0,
  currency_code text NOT NULL DEFAULT 'USD',
  region text NOT NULL DEFAULT 'Africa',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fuel_subsidy_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view fuel rates"
  ON public.fuel_subsidy_rates FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Only admins can insert fuel rates"
  ON public.fuel_subsidy_rates FOR INSERT
  TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can update fuel rates"
  ON public.fuel_subsidy_rates FOR UPDATE
  TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can delete fuel rates"
  ON public.fuel_subsidy_rates FOR DELETE
  TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Partner gas stations
CREATE TABLE IF NOT EXISTS public.partner_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country_code text NOT NULL,
  city text,
  address text,
  contact_phone text,
  owner_user_id uuid NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  total_redemptions integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.partner_stations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active stations visible to authenticated users"
  ON public.partner_stations FOR SELECT
  TO authenticated USING (is_active = true OR owner_user_id = auth.uid());

CREATE POLICY "Partners can update their own station"
  ON public.partner_stations FOR UPDATE
  TO authenticated USING (owner_user_id = auth.uid());

CREATE POLICY "Admins or partners can insert stations"
  ON public.partner_stations FOR INSERT
  TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'partner'::app_role));

-- Fuel redemptions (vouchers)
CREATE TABLE IF NOT EXISTS public.fuel_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  country_code text NOT NULL,
  liters numeric NOT NULL,
  ecoin_amount numeric NOT NULL,
  subsidy_rate numeric NOT NULL,
  fuel_price_at_redemption numeric NOT NULL,
  voucher_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  partner_station_id uuid REFERENCES public.partner_stations(id),
  verified_by uuid,
  verified_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fuel_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own redemptions"
  ON public.fuel_redemptions FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can create their own redemptions"
  ON public.fuel_redemptions FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Partners can view redemptions for their station"
  ON public.fuel_redemptions FOR SELECT
  TO authenticated USING (
    partner_station_id IN (
      SELECT ps.id FROM public.partner_stations ps WHERE ps.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Partners can update redemptions for their station"
  ON public.fuel_redemptions FOR UPDATE
  TO authenticated USING (
    partner_station_id IN (
      SELECT ps.id FROM public.partner_stations ps WHERE ps.owner_user_id = auth.uid()
    )
  );

-- ECOIN purchase requests
CREATE TABLE IF NOT EXISTS public.ecoin_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount_usd numeric NOT NULL,
  ecoin_amount numeric NOT NULL,
  payment_method text NOT NULL DEFAULT 'crypto',
  wallet_address text,
  tx_hash text,
  status text NOT NULL DEFAULT 'pending',
  screenshot_url text,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ecoin_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own purchases"
  ON public.ecoin_purchases FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can create their own purchases"
  ON public.ecoin_purchases FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

-- Seed fuel subsidy rates for key markets
INSERT INTO public.fuel_subsidy_rates (country_code, country_name, fuel_price_usd, subsidy_percent, ecoin_per_liter, currency_code, region) VALUES
  ('KE', 'Kenya', 1.45, 30, 0.85, 'KES', 'Africa'),
  ('NG', 'Nigeria', 0.55, 35, 0.30, 'NGN', 'Africa'),
  ('IN', 'India', 1.25, 25, 0.78, 'INR', 'Asia'),
  ('GH', 'Ghana', 1.35, 28, 0.82, 'GHS', 'Africa'),
  ('TZ', 'Tanzania', 1.30, 30, 0.76, 'TZS', 'Africa'),
  ('UG', 'Uganda', 1.40, 27, 0.85, 'UGX', 'Africa'),
  ('ZA', 'South Africa', 1.55, 22, 0.95, 'ZAR', 'Africa'),
  ('PK', 'Pakistan', 1.10, 30, 0.64, 'PKR', 'Asia'),
  ('BD', 'Bangladesh', 1.05, 32, 0.60, 'BDT', 'Asia'),
  ('PH', 'Philippines', 1.20, 25, 0.75, 'PHP', 'Asia'),
  ('AE', 'UAE', 0.75, 0, 0.60, 'AED', 'Middle East'),
  ('US', 'United States', 1.05, 0, 0.85, 'USD', 'Americas'),
  ('GB', 'United Kingdom', 2.10, 0, 1.70, 'GBP', 'Europe'),
  ('DE', 'Germany', 2.05, 0, 1.65, 'EUR', 'Europe'),
  ('FR', 'France', 2.15, 0, 1.73, 'EUR', 'Europe')
ON CONFLICT (country_code) DO NOTHING;

-- Triggers for updated_at
CREATE TRIGGER set_fuel_subsidy_rates_updated_at BEFORE UPDATE ON public.fuel_subsidy_rates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_partner_stations_updated_at BEFORE UPDATE ON public.partner_stations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_fuel_redemptions_updated_at BEFORE UPDATE ON public.fuel_redemptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_ecoin_purchases_updated_at BEFORE UPDATE ON public.ecoin_purchases FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

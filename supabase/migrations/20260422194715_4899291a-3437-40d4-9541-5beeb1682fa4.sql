-- Carbon credit batches (each represents 1 tonne / 1000 kg CO2)
CREATE TABLE public.carbon_credit_batches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  certificate_number TEXT NOT NULL UNIQUE,
  total_kg_co2 NUMERIC NOT NULL DEFAULT 0,
  user_count INTEGER NOT NULL DEFAULT 0,
  actions_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'sold', 'retired')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  issued_at TIMESTAMPTZ,
  sold_at TIMESTAMPTZ,
  sale_price_usd NUMERIC,
  buyer_info JSONB,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_carbon_batches_status ON public.carbon_credit_batches(status);
CREATE INDEX idx_carbon_batches_created ON public.carbon_credit_batches(created_at DESC);

ALTER TABLE public.carbon_credit_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view carbon credit batches"
ON public.carbon_credit_batches FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage carbon credit batches"
ON public.carbon_credit_batches FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER carbon_batches_updated_at
BEFORE UPDATE ON public.carbon_credit_batches
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Per-user carbon contributions
CREATE TABLE public.user_carbon_contributions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  batch_id UUID REFERENCES public.carbon_credit_batches(id) ON DELETE SET NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  kg_co2 NUMERIC NOT NULL DEFAULT 0,
  steps_kg NUMERIC NOT NULL DEFAULT 0,
  transport_kg NUMERIC NOT NULL DEFAULT 0,
  trees_kg NUMERIC NOT NULL DEFAULT 0,
  recycling_kg NUMERIC NOT NULL DEFAULT 0,
  actions_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_start, period_end)
);

CREATE INDEX idx_user_carbon_user ON public.user_carbon_contributions(user_id);
CREATE INDEX idx_user_carbon_batch ON public.user_carbon_contributions(batch_id);

ALTER TABLE public.user_carbon_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own carbon contributions"
ON public.user_carbon_contributions FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage carbon contributions"
ON public.user_carbon_contributions FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER user_carbon_updated_at
BEFORE UPDATE ON public.user_carbon_contributions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Engine run log
CREATE TABLE public.carbon_engine_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  run_date DATE NOT NULL DEFAULT CURRENT_DATE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_kg_processed NUMERIC NOT NULL DEFAULT 0,
  batches_created INTEGER NOT NULL DEFAULT 0,
  users_processed INTEGER NOT NULL DEFAULT 0,
  actions_processed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  error_message TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_engine_runs_date ON public.carbon_engine_runs(run_date DESC);

ALTER TABLE public.carbon_engine_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view engine runs"
ON public.carbon_engine_runs FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- RPC: aggregated stats for admin dashboard
CREATE OR REPLACE FUNCTION public.get_carbon_credit_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_batches INTEGER;
  v_total_kg NUMERIC;
  v_issued_count INTEGER;
  v_sold_count INTEGER;
  v_draft_count INTEGER;
  v_pending_kg NUMERIC;
  v_total_users INTEGER;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT
    COUNT(*),
    COALESCE(SUM(total_kg_co2), 0),
    COUNT(*) FILTER (WHERE status = 'issued'),
    COUNT(*) FILTER (WHERE status = 'sold'),
    COUNT(*) FILTER (WHERE status = 'draft')
  INTO v_total_batches, v_total_kg, v_issued_count, v_sold_count, v_draft_count
  FROM public.carbon_credit_batches;

  SELECT COALESCE(SUM(kg_co2), 0)
  INTO v_pending_kg
  FROM public.user_carbon_contributions
  WHERE batch_id IS NULL;

  SELECT COUNT(DISTINCT user_id)
  INTO v_total_users
  FROM public.user_carbon_contributions;

  RETURN jsonb_build_object(
    'total_batches', v_total_batches,
    'total_kg_co2', v_total_kg,
    'total_tonnes', ROUND(v_total_kg / 1000.0, 3),
    'issued_count', v_issued_count,
    'sold_count', v_sold_count,
    'draft_count', v_draft_count,
    'pending_kg', v_pending_kg,
    'pending_progress_pct', LEAST(100, ROUND((v_pending_kg / 1000.0) * 100, 2)),
    'contributing_users', v_total_users
  );
END;
$$;
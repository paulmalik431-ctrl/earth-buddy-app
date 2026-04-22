-- Monthly dividend pool
CREATE TABLE public.dividend_pool (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  month DATE NOT NULL UNIQUE,
  total_amount_ecoin NUMERIC NOT NULL DEFAULT 0,
  total_eligible_users INTEGER NOT NULL DEFAULT 0,
  distributed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.dividend_pool ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view dividend pools"
  ON public.dividend_pool FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert dividend pools"
  ON public.dividend_pool FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update dividend pools"
  ON public.dividend_pool FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete dividend pools"
  ON public.dividend_pool FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_dividend_pool_updated_at
  BEFORE UPDATE ON public.dividend_pool
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Corporate contributors
CREATE TABLE public.dividend_corporate_contributions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  contribution_ecoin NUMERIC NOT NULL DEFAULT 0,
  contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  logo_url TEXT,
  website_url TEXT,
  pool_id UUID REFERENCES public.dividend_pool(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.dividend_corporate_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view corporate contributions"
  ON public.dividend_corporate_contributions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert corporate contributions"
  ON public.dividend_corporate_contributions FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update corporate contributions"
  ON public.dividend_corporate_contributions FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete corporate contributions"
  ON public.dividend_corporate_contributions FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_dividend_corporate_contributions_updated_at
  BEFORE UPDATE ON public.dividend_corporate_contributions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_dividend_corp_date ON public.dividend_corporate_contributions(contribution_date DESC);

-- Per-user monthly distributions
CREATE TABLE public.dividend_distributions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  pool_id UUID REFERENCES public.dividend_pool(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  amount_ecoin NUMERIC NOT NULL DEFAULT 0,
  share_score NUMERIC NOT NULL DEFAULT 0,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, month)
);

ALTER TABLE public.dividend_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own dividend distributions"
  ON public.dividend_distributions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all dividend distributions"
  ON public.dividend_distributions FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert dividend distributions"
  ON public.dividend_distributions FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update dividend distributions"
  ON public.dividend_distributions FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete dividend distributions"
  ON public.dividend_distributions FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_dividend_distributions_updated_at
  BEFORE UPDATE ON public.dividend_distributions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_dividend_dist_user ON public.dividend_distributions(user_id, month DESC);
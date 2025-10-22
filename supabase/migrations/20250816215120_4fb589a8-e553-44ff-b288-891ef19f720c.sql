-- Create table for tracking USD earnings from ads
CREATE TABLE public.user_earnings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  amount_usd DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  source TEXT NOT NULL DEFAULT 'ad_watch' CHECK (source IN ('ad_watch', 'project_support', 'bonus')),
  project_id TEXT,
  transaction_type TEXT NOT NULL DEFAULT 'earn' CHECK (transaction_type IN ('earn', 'withdraw', 'penalty')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_earnings ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own earnings" 
ON public.user_earnings 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own earnings" 
ON public.user_earnings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create user balances table for USD
CREATE TABLE public.user_usd_balances (
  user_id UUID NOT NULL PRIMARY KEY,
  available_balance DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  total_earned DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  total_withdrawn DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  withdrawal_method TEXT,
  withdrawal_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_usd_balances ENABLE ROW LEVEL SECURITY;

-- Create policies for user balances
CREATE POLICY "Users can view their own USD balance" 
ON public.user_usd_balances 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own USD balance" 
ON public.user_usd_balances 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own USD balance" 
ON public.user_usd_balances 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create function to update USD balance when earnings are added
CREATE OR REPLACE FUNCTION public.update_usd_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update or insert user balance
  INSERT INTO user_usd_balances (user_id, available_balance, total_earned)
  VALUES (
    NEW.user_id, 
    CASE 
      WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
      WHEN NEW.transaction_type = 'withdraw' THEN -NEW.amount_usd
      ELSE 0
    END,
    CASE 
      WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
      ELSE 0
    END
  )
  ON CONFLICT (user_id) 
  DO UPDATE SET
    available_balance = user_usd_balances.available_balance + 
      CASE 
        WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
        WHEN NEW.transaction_type = 'withdraw' THEN -NEW.amount_usd
        ELSE 0
      END,
    total_earned = user_usd_balances.total_earned + 
      CASE 
        WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
        ELSE 0
      END,
    total_withdrawn = user_usd_balances.total_withdrawn + 
      CASE 
        WHEN NEW.transaction_type = 'withdraw' THEN NEW.amount_usd
        ELSE 0
      END,
    updated_at = now();
    
  RETURN NEW;
END;
$$;

-- Create trigger for automatic balance updates
CREATE TRIGGER update_user_usd_balance_trigger
AFTER INSERT ON public.user_earnings
FOR EACH ROW
EXECUTE FUNCTION public.update_usd_balance();

-- Create trigger for updated_at timestamp
CREATE TRIGGER update_user_earnings_updated_at
BEFORE UPDATE ON public.user_earnings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_usd_balances_updated_at
BEFORE UPDATE ON public.user_usd_balances
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
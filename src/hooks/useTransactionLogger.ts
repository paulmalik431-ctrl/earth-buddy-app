import { supabase } from "@/integrations/supabase/client";

export const useTransactionLogger = () => {
  const logTransaction = async (
    amount: number,
    type: 'mining' | 'bonus' | 'support' | 'withdrawal' | 'referral',
    description?: string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          amount,
          type,
          description
        });

      if (error) {
        console.error('Error logging transaction:', error);
      }
    } catch (error) {
      console.error('Error in logTransaction:', error);
    }
  };

  return { logTransaction };
};

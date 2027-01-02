import { supabase } from './supabase';
import { realTrees, type Planting } from './trees';

type ForestRow = {
  id: string;
  status: string;
  ecoin_awarded: number | null;
  planted_at: string | null;
  followup_due_at: string | null;
  followup_submitted_at: string | null;
};

const COLUMNS = 'id, status, ecoin_awarded, planted_at, created_at, followup_due_at, followup_submitted_at, rejection_reason';

/**
 * The signed-in user's trees, newest first.
 *
 * Read through get_my_forest(), which runs on the server with its own rights
 * and already leaves out the follow-up bookkeeping rows. Reading the table
 * directly is only the fallback: on the live backend its read policy calls a
 * role check that ordinary accounts are not allowed to run, so the direct
 * query is refused for everyone.
 */
export async function loadTrees(userId: string): Promise<{ rows: Planting[]; failed: boolean }> {
  const forest = await supabase.rpc('get_my_forest');
  if (!forest.error && Array.isArray(forest.data)) {
    const rows = (forest.data as ForestRow[]).map(
      (r): Planting => ({
        id: r.id,
        status: r.status,
        ecoin_awarded: r.ecoin_awarded,
        planted_at: r.planted_at,
        // The list does not return created_at; a tree is created when it is planted.
        created_at: r.planted_at ?? new Date(0).toISOString(),
        followup_due_at: r.followup_due_at,
        followup_submitted_at: r.followup_submitted_at,
        rejection_reason: null,
      }),
    );
    return { rows, failed: false };
  }
  const table = await supabase
    .from('planting_records')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (table.error) return { rows: [], failed: true };
  return { rows: realTrees((table.data as Planting[]) ?? []), failed: false };
}

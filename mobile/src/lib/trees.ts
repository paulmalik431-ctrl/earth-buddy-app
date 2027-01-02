/** One row of planting_records as the app reads it. */
export type Planting = {
  id: string;
  status: string;
  ecoin_awarded: number | null;
  planted_at: string | null;
  created_at: string;
  followup_due_at: string | null;
  followup_submitted_at: string | null;
  rejection_reason: string | null;
};

/**
 * How the backend treats a tree:
 *  - submitted: status "pending", a deposit is credited, and a follow-up
 *    photo falls due 30 days later;
 *  - follow-up photo accepted at the same spot: status "verified" and the
 *    rest of the reward is credited;
 *  - "rejected" if it was not approved.
 * When a follow-up is accepted the backend also stores a bookkeeping row (so
 * the second photo cannot be reused) marked "followup_marker:<tree id>". That
 * row is not a tree and must never be shown or counted.
 */
export type TreeState = 'planted' | 'due' | 'verified' | 'rejected';

export const isMarker = (p: Pick<Planting, 'rejection_reason'>) =>
  typeof p.rejection_reason === 'string' && p.rejection_reason.startsWith('followup_marker:');

/** The user's trees, without the backend's bookkeeping rows. */
export const realTrees = <P extends Pick<Planting, 'rejection_reason'>>(rows: P[]): P[] => rows.filter((p) => !isMarker(p));

export function treeState(p: Pick<Planting, 'status' | 'followup_due_at'>, now = Date.now()): TreeState {
  if (p.status === 'rejected') return 'rejected';
  if (p.status === 'verified') return 'verified';
  return p.followup_due_at && new Date(p.followup_due_at).getTime() <= now ? 'due' : 'planted';
}

/**
 * How grown the tree is drawn, 0 to 12. A planted tree grows through the wait
 * for its follow-up photo (2 up to 8), stops there until the photo is taken,
 * and is fully grown once verified.
 */
export function treeStage(p: Pick<Planting, 'status' | 'followup_due_at' | 'planted_at' | 'created_at'>, now = Date.now()): number {
  const state = treeState(p, now);
  if (state === 'rejected') return 0;
  if (state === 'verified') return 12;
  if (state === 'due') return 8;
  const start = new Date(p.planted_at ?? p.created_at).getTime();
  const end = p.followup_due_at ? new Date(p.followup_due_at).getTime() : NaN;
  const share = end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 0;
  return 2 + Math.round(share * 12) / 2;
}

/** Counts for the forest summary and badges. Rejected trees are not counted as planted. */
export function treeCounts(rows: Pick<Planting, 'status' | 'rejection_reason' | 'followup_due_at'>[], now = Date.now()) {
  const trees = realTrees(rows);
  return {
    planted: trees.filter((p) => p.status !== 'rejected').length,
    verified: trees.filter((p) => p.status === 'verified').length,
    due: trees.filter((p) => treeState(p, now) === 'due').length,
  };
}

/** Whether a tree was submitted, or a follow-up accepted, since the given time. */
export const actedSince = (rows: Pick<Planting, 'created_at' | 'followup_submitted_at' | 'rejection_reason' | 'status'>[], since: number) =>
  realTrees(rows).some(
    (p) =>
      p.status !== 'rejected' &&
      (new Date(p.created_at).getTime() >= since || (!!p.followup_submitted_at && new Date(p.followup_submitted_at).getTime() >= since)),
  );

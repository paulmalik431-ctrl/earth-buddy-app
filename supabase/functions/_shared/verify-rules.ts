// ECO Verify decision rules. Pure and unit-tested: the AI supplies observations,
// these rules decide the recommendation, and a human reviewer makes the final call.
// Ambiguous evidence is always "unresolved" — never an accusation.

export type Recommendation = "consistent" | "unresolved" | "contradicted";
export type TriState = "yes" | "no" | "unclear";

export interface SparkObservation {
  sapling_in_planting_photo: TriState;
  sapling_in_followup_photo: TriState | null; // null when no follow-up photo
  same_site: TriState | null;                 // null when no follow-up photo
  tree_alive_at_followup: TriState | null;    // null when no follow-up photo
  possibly_ai_generated_or_edited: boolean;
  confidence: number;                         // 0..1, the model's own calibration
  notes: string;
}

export interface VerifyInput {
  samCountPlanting: number;
  samCountFollowup: number | null; // null when no follow-up photo
  spark: SparkObservation;
  daysBetweenPhotos: number | null; // null when no follow-up photo
}

export interface VerifyOutcome {
  recommendation: Recommendation;
  reasons: string[];
}

export const MIN_FOLLOWUP_DAYS = 25;
export const CONFIDENT = 0.7;

export function decide(input: VerifyInput): VerifyOutcome {
  const { spark } = input;
  const contradictions: string[] = [];
  const doubts: string[] = [];
  const confident = spark.confidence >= CONFIDENT;
  const hasFollowup = input.samCountFollowup !== null;

  if (input.samCountPlanting === 0) doubts.push("SAM 3.1 found no sapling in the planting photo.");
  if (spark.sapling_in_planting_photo === "no") (confident ? contradictions : doubts).push("Muse Spark sees no sapling in the planting photo.");
  if (spark.possibly_ai_generated_or_edited) doubts.push("Muse Spark flagged the photos as possibly AI-generated or edited.");

  if (hasFollowup) {
    if (input.samCountFollowup === 0) doubts.push("SAM 3.1 found no sapling in the follow-up photo.");
    if (spark.same_site === "no") (confident ? contradictions : doubts).push("The follow-up photo appears to show a different place.");
    if (spark.same_site === "unclear") doubts.push("Could not confirm the follow-up shows the same site.");
    if (spark.tree_alive_at_followup === "no") (confident ? contradictions : doubts).push("The tree does not appear to have survived to the follow-up.");
    if (input.daysBetweenPhotos !== null && input.daysBetweenPhotos < MIN_FOLLOWUP_DAYS) {
      doubts.push(`Follow-up came ${input.daysBetweenPhotos} days after planting (expected at least ${MIN_FOLLOWUP_DAYS}).`);
    }
  }

  if (contradictions.length) return { recommendation: "contradicted", reasons: [...contradictions, ...doubts] };
  if (doubts.length) return { recommendation: "unresolved", reasons: doubts };
  return {
    recommendation: "consistent",
    reasons: [hasFollowup
      ? "A sapling is visible at planting and alive at the same site at follow-up."
      : "A sapling is visible in the planting photo. Survival is checked at the follow-up."],
  };
}

export function daysBetween(fromIso: string, toIso: string | null): number | null {
  if (!toIso) return null;
  const ms = Date.parse(toIso) - Date.parse(fromIso);
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 86_400_000);
}

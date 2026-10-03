// ECO Admin (ops) data helpers. Permissions are enforced by RLS + SECURITY DEFINER checks in the database;
// nothing here is a security boundary.
import { supabase } from "@/integrations/supabase/client";

// ops_* tables are new; use an untyped handle so this feature is isolated from generated types churn.
export const db = supabase as any;

export const RECORD_TYPES = ["activity", "resource", "opportunity", "claim", "transaction"] as const;
export const STATUSES = ["new", "under_review", "action_required", "verified", "rejected"] as const;
export const ASSURANCE = ["self_reported", "ai_flagged", "human_reviewed", "independently_verified"] as const;
export const FLAG_KINDS = ["duplicate", "inconsistency", "missing_evidence", "contradiction", "other"] as const;
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;

export type OpsRecord = {
  id: string; record_type: string; title: string; submitter_user_id: string | null; responsible_person: string | null;
  organisation: string | null; contact: string | null; description: string | null; event_date: string | null; location_text: string | null;
  county: string | null; lat: number | null; lng: number | null; purpose: string | null; process: string | null; costs: number | null;
  revenue: number | null; quantity: number | null; quantity_unit: string | null; next_action: string | null; source: string; status: string;
  status_reason: string | null; assurance_level: string; assigned_reviewer: string | null; assigned_officer: string | null;
  follow_up_action: string | null; follow_up_due: string | null; is_test: boolean; created_at: string; updated_at: string;
};
export type OpsFlag = {
  id: string; record_id: string; kind: string; severity: string; origin: string; explanation: string; source_record_ids: string[];
  confidence: number | null; status: string; resolution_reason: string | null; created_at: string; resolved_at: string | null;
};

export const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Turn a Postgres/PostgREST error into a readable sentence. */
export function errText(e: unknown): string {
  const m = (e as any)?.message ?? String(e ?? "Unknown error");
  if (/row-level security|permission denied/i.test(m)) return "You don't have permission to do that.";
  if (/check constraint/i.test(m)) return "One of the values is not allowed or is too long.";
  return m;
}

export async function sha256Hex(file: File): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function uploadEvidence(recordId: string, file: File, userId: string) {
  if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name} is larger than 20 MB`);
  const sha = await sha256Hex(file);
  const safe = file.name.replace(/[^\w.-]+/g, "_").slice(-120);
  const path = `${recordId}/${crypto.randomUUID()}-${safe}`;
  const { error: upErr } = await supabase.storage.from("ops-evidence").upload(path, file, { contentType: file.type || undefined });
  if (upErr) throw new Error(`Upload failed for ${file.name}: ${upErr.message}`);
  const { error } = await db.from("ops_evidence").insert({
    record_id: recordId, file_path: path, file_name: file.name.slice(0, 255), mime: file.type || null, size_bytes: file.size, sha256: sha, uploaded_by: userId,
  });
  if (error) throw new Error(errText(error));
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    const safe = /^[=+\-@]/.test(s) ? "'" + s : s; // spreadsheet formula-injection guard
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

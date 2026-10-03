import type { OptionAssumptions, OptionId, SharedAssumptions } from "./calc";
import { DEFAULT_OPTIONS, DEFAULT_SHARED } from "./scenario";

export type Verification = "SELF-REPORTED" | "INDEPENDENTLY VERIFIED";

export interface DecisionRecord { option: OptionId; by: string; date: string }
export interface OutcomeEntry {
  id: string;
  kind: "transaction" | "outcome";
  date: string;
  description: string;
  verification: Verification;
  verifier?: string;
  reference?: string;
}

export interface DemoState {
  shared: SharedAssumptions;
  options: Record<OptionId, OptionAssumptions>;
  decision: DecisionRecord | null;
  entries: OutcomeEntry[];
  brief: unknown | null;
}

const KEY = "eco_intelligence_demo_v1";

export const defaultState = (): DemoState => ({
  shared: { ...DEFAULT_SHARED },
  options: JSON.parse(JSON.stringify(DEFAULT_OPTIONS)),
  decision: null,
  entries: [],
  brief: null,
});

export function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}

export function saveState(s: DemoState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* quota */ }
}

export function clearState() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

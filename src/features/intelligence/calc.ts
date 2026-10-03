// Pure, deterministic calculations for Climate Opportunity Intelligence.
// No AI involved. All figures derived here are HYPOTHETICAL sample values.

export type OptionId = "briquettes" | "biochar" | "bedding";
export type Feedstock = "husk" | "straw" | "both";

export interface SharedAssumptions {
  paddyTonnesPerYear: number;
  huskRatio: number; // residue-to-product ratio (literature range, verify locally)
  strawRatio: number; // residue-to-product ratio (literature range, verify locally)
  collectionRate: number; // share of residue realistically collectable (0-1)
}

export interface OptionAssumptions {
  feedstock: Feedstock;
  conversionYield: number; // tonnes output per tonne feedstock
  pricePerTonne: number; // KES per tonne output (hypothetical)
  opexPerTonne: number; // KES per tonne output
  transportKm: number; // one-way km to market
  transportCostPerTonneKm: number; // KES
  capex: number; // KES upfront
}

export interface OptionResult {
  feedstockTonnes: number;
  outputTonnes: number;
  revenue: number;
  opex: number;
  transport: number;
  netAnnual: number;
  paybackYears: number | null; // null when net annual <= 0
  paybackLow: number | null; // price +20%
  paybackHigh: number | null; // price -20%
}

export const residueVolume = (paddy: number, ratio: number) =>
  Math.max(0, paddy) * Math.max(0, ratio);

export function feedstockAvailable(s: SharedAssumptions, f: Feedstock): number {
  const husk = residueVolume(s.paddyTonnesPerYear, s.huskRatio);
  const straw = residueVolume(s.paddyTonnesPerYear, s.strawRatio);
  const raw = f === "husk" ? husk : f === "straw" ? straw : husk + straw;
  return raw * clamp01(s.collectionRate);
}

export function simplePayback(capex: number, netAnnual: number): number | null {
  if (!(netAnnual > 0)) return null;
  return Math.max(0, capex) / netAnnual;
}

export function computeOption(
  s: SharedAssumptions,
  o: OptionAssumptions,
  priceFactor = 1,
): Omit<OptionResult, "paybackLow" | "paybackHigh"> {
  const feedstockTonnes = feedstockAvailable(s, o.feedstock);
  const outputTonnes = feedstockTonnes * Math.max(0, o.conversionYield);
  const revenue = outputTonnes * Math.max(0, o.pricePerTonne) * priceFactor;
  const opex = outputTonnes * Math.max(0, o.opexPerTonne);
  const transport = outputTonnes * Math.max(0, o.transportKm) * Math.max(0, o.transportCostPerTonneKm);
  const netAnnual = revenue - opex - transport;
  return {
    feedstockTonnes,
    outputTonnes,
    revenue,
    opex,
    transport,
    netAnnual,
    paybackYears: simplePayback(o.capex, netAnnual),
  };
}

export function evaluateOption(s: SharedAssumptions, o: OptionAssumptions): OptionResult {
  const base = computeOption(s, o, 1);
  const hi = computeOption(s, o, 1.2);
  const lo = computeOption(s, o, 0.8);
  return { ...base, paybackLow: hi.paybackYears, paybackHigh: lo.paybackYears };
}

export function pickRecommended(results: Record<OptionId, OptionResult>): OptionId | null {
  let best: OptionId | null = null;
  for (const id of Object.keys(results) as OptionId[]) {
    const p = results[id].paybackYears;
    if (p === null) continue;
    if (best === null || p < (results[best].paybackYears as number)) best = id;
  }
  return best;
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

// ---------- Integrity checks ----------

/** Deterministic FNV-1a 32-bit fingerprint of normalised document content. */
export function fingerprint(content: string): string {
  const norm = content.trim().replace(/\s+/g, " ").toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    h ^= norm.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export interface IntegrityInput {
  declaredMembers: number;
  registerMembers: number;
  documents: { id: string; title: string; content: string }[];
  claims: { id: string; text: string; requiresContract: boolean; supportingContractIds: string[] }[];
}

export interface IntegrityIndicator {
  id: string;
  title: string;
  detail: string;
  relatedIds: string[];
}

export function runIntegrityChecks(input: IntegrityInput): IntegrityIndicator[] {
  const out: IntegrityIndicator[] = [];

  if (input.declaredMembers !== input.registerMembers) {
    const diff = input.declaredMembers - input.registerMembers;
    out.push({
      id: "IND-MEMBERS",
      title: "Membership count mismatch",
      detail: `Cooperative profile states ${input.declaredMembers.toLocaleString()} members; member register sample lists ${input.registerMembers.toLocaleString()} (difference ${diff.toLocaleString()}).`,
      relatedIds: [],
    });
  }

  const byFp = new Map<string, string[]>();
  for (const d of input.documents) {
    const fp = fingerprint(d.content);
    byFp.set(fp, [...(byFp.get(fp) ?? []), d.id]);
  }
  for (const [fp, ids] of byFp) {
    if (ids.length > 1) {
      out.push({
        id: `IND-DUP-${fp}`,
        title: "Duplicate evidence document",
        detail: `Items ${ids.join(", ")} share identical fingerprint ${fp}. Counted once for assessment.`,
        relatedIds: ids,
      });
    }
  }

  for (const c of input.claims) {
    if (c.requiresContract && c.supportingContractIds.length === 0) {
      out.push({
        id: `IND-UNSUP-${c.id}`,
        title: "Unsupported claim",
        detail: `"${c.text}" has no supporting contract or signed document.`,
        relatedIds: [c.id],
      });
    }
  }
  return out;
}

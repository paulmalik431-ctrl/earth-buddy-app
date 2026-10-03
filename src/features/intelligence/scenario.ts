import type { OptionAssumptions, OptionId, SharedAssumptions } from "./calc";

export type Provenance = "VERIFIED" | "REPORTED" | "ESTIMATED" | "HYPOTHETICAL";

export type SectionKey =
  | "resource"
  | "uses"
  | "demand"
  | "opcost"
  | "transport"
  | "financing"
  | "regulatory"
  | "environment";

export const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "resource", label: "Resource availability" },
  { key: "uses", label: "Potential uses" },
  { key: "demand", label: "Buyer demand" },
  { key: "opcost", label: "Operating costs" },
  { key: "transport", label: "Transport" },
  { key: "financing", label: "Financing needs" },
  { key: "regulatory", label: "Regulatory constraints" },
  { key: "environment", label: "Environmental considerations" },
];

export interface EvidenceItem {
  id: string;
  section: SectionKey;
  title: string;
  detail: string;
  source: string;
  date: string;
  tag: Provenance;
  formula?: string;
  documentContent?: string; // used for fingerprinting
}

export const SCENARIO = {
  title: "Sample cooperative, Kirinyaga County",
  subtitle: "Smallholder rice growers with underused rice husk and straw",
  declaredMembers: 1200,
  registerMembers: 850,
  currency: "KES",
};

export const EVIDENCE: EvidenceItem[] = [
  { id: "E1", section: "resource", title: "Annual paddy production", detail: "Cooperative reports roughly 2,400 tonnes of paddy delivered per year across two seasons.", source: "Sample cooperative annual statement", date: "2026-03-14", tag: "REPORTED", documentContent: "Annual statement: paddy delivered approx 2400 tonnes, two seasons, milling at shared facility." },
  { id: "E2", section: "resource", title: "Husk and straw volume", detail: "Residue volume derived from paddy production and residue-to-product ratios (literature range, verify locally).", source: "Calculated in this tool", date: "2026-10-01", tag: "ESTIMATED", formula: "residue = paddy t × RPR × collection rate" },
  { id: "E3", section: "resource", title: "Current residue handling", detail: "Members state most straw is burned in-field and husk piles accumulate at the mill.", source: "Sample cooperative member meeting notes", date: "2026-04-02", tag: "REPORTED", documentContent: "Meeting notes: straw mostly burned after harvest; husk heaps at mill yard, occasional smouldering." },
  { id: "E4", section: "uses", title: "Three candidate uses", detail: "Briquettes for institutional cooking, biochar for soil improvement, husk as animal bedding.", source: "Scenario design assumption", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E5", section: "demand", title: "Buyer commitment claim", detail: "Cooperative states \"a buyer has committed to 500 tonnes\" of briquettes per year. No contract supplied.", source: "Sample cooperative verbal statement", date: "2026-05-20", tag: "REPORTED" },
  { id: "E6", section: "demand", title: "Institutional fuel demand", detail: "Assumed demand from local schools and institutions for cleaner solid fuel.", source: "Scenario assumption", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E7", section: "opcost", title: "Processing cost per tonne", detail: "Operating cost per tonne of output for each option (labour, energy, maintenance).", source: "Scenario assumption", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E8", section: "transport", title: "Distance to market", detail: "Assumed road distance from mill to buyers; cost per tonne-km is an assumption.", source: "Scenario assumption", date: "2026-10-01", tag: "HYPOTHETICAL", formula: "transport = output t × km × cost per t-km" },
  { id: "E9", section: "financing", title: "Equipment capex", detail: "Upfront equipment cost per option (press, kiln, baling).", source: "Scenario assumption", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E10", section: "financing", title: "Simple payback", detail: "Payback derived from capex and net annual margin. Range uses price ±20%.", source: "Calculated in this tool", date: "2026-10-01", tag: "ESTIMATED", formula: "payback = capex ÷ (revenue − opex − transport)" },
  { id: "E11", section: "regulatory", title: "Carbon-removal credits", detail: "Any future biochar carbon-removal credits would need an approved methodology and independent verification. Not included in economics.", source: "Scenario note", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E12", section: "regulatory", title: "Business and fuel standards", detail: "Local licensing and fuel quality standards are not yet checked.", source: "Scenario note", date: "2026-10-01", tag: "HYPOTHETICAL" },
  { id: "E13", section: "environment", title: "Avoided open burning", detail: "Diverting straw from in-field burning could reduce local smoke exposure. Not quantified.", source: "Sample cooperative member meeting notes", date: "2026-04-02", tag: "REPORTED" },
  { id: "E14", section: "environment", title: "Residue meeting notes (re-uploaded)", detail: "Second copy of the member meeting notes submitted as separate evidence.", source: "Sample cooperative upload", date: "2026-06-11", tag: "REPORTED", documentContent: "Meeting notes: straw mostly burned after harvest; husk heaps at mill yard, occasional smouldering." },
];

export const CLAIMS = [
  { id: "E5", text: "A buyer has committed to 500 tonnes", requiresContract: true, supportingContractIds: [] as string[] },
];

export const OPTION_META: Record<OptionId, { label: string; short: string; confidence: "low" | "medium" | "high"; confidenceReason: string; feasibility: string[]; missing: string[]; evidence: string[] }> = {
  briquettes: {
    label: "Briquettes for institutional cooking fuel",
    short: "Briquettes",
    confidence: "medium",
    confidenceReason: "Simple technology and plausible local demand, but the buyer commitment is unsupported.",
    feasibility: ["Uses husk directly; straw needs shredding.", "Press and drying space required at the mill.", "Demand depends on institutions switching fuel."],
    missing: ["Signed offtake agreement", "Measured husk moisture content", "Local briquette price survey"],
    evidence: ["E1", "E2", "E5", "E6", "E7", "E9"],
  },
  biochar: {
    label: "Biochar for soil improvement",
    short: "Biochar",
    confidence: "low",
    confidenceReason: "Low conversion yield and untested farmer willingness to pay. Carbon credits excluded: they would require an approved methodology and independent verification.",
    feasibility: ["Kiln operation needs training and emissions control.", "Members could use output on own fields.", "Any carbon-removal credits need approved methodology + independent verification."],
    missing: ["Soil trial results", "Farmer willingness-to-pay data", "Kiln emissions data"],
    evidence: ["E2", "E7", "E9", "E11", "E13"],
  },
  bedding: {
    label: "Sale of husk as animal bedding",
    short: "Animal bedding",
    confidence: "medium",
    confidenceReason: "Minimal processing and low capex, but low price and transport sensitivity.",
    feasibility: ["Bag or bale husk only; low skill requirement.", "Price is low, so transport cost dominates.", "Straw remains unused."],
    missing: ["Poultry and dairy buyer list", "Bagging labour cost", "Seasonal demand pattern"],
    evidence: ["E1", "E2", "E7", "E8"],
  },
};

export const DEFAULT_SHARED: SharedAssumptions = {
  paddyTonnesPerYear: 2400,
  huskRatio: 0.2,
  strawRatio: 0.75,
  collectionRate: 0.6,
};

export const DEFAULT_OPTIONS: Record<OptionId, OptionAssumptions> = {
  briquettes: { feedstock: "both", conversionYield: 0.85, pricePerTonne: 14000, opexPerTonne: 6500, transportKm: 25, transportCostPerTonneKm: 30, capex: 9000000 },
  biochar: { feedstock: "both", conversionYield: 0.3, pricePerTonne: 22000, opexPerTonne: 12000, transportKm: 15, transportCostPerTonneKm: 30, capex: 7000000 },
  bedding: { feedstock: "husk", conversionYield: 1, pricePerTonne: 5000, opexPerTonne: 1800, transportKm: 40, transportCostPerTonneKm: 30, capex: 800000 },
};

export const OPTION_IDS: OptionId[] = ["briquettes", "biochar", "bedding"];

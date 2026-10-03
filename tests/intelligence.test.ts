import { describe, expect, test } from "bun:test";
import {
  computeOption, evaluateOption, feedstockAvailable, fingerprint, pickRecommended,
  residueVolume, runIntegrityChecks, simplePayback,
} from "../src/features/intelligence/calc";
import { CLAIMS, DEFAULT_OPTIONS, DEFAULT_SHARED, EVIDENCE, OPTION_IDS, SCENARIO } from "../src/features/intelligence/scenario";

describe("unit economics", () => {
  test("residue volume = paddy × ratio", () => {
    expect(residueVolume(2400, 0.2)).toBe(480);
    expect(residueVolume(-5, 0.2)).toBe(0);
  });
  test("feedstock applies collection rate", () => {
    expect(feedstockAvailable(DEFAULT_SHARED, "husk")).toBeCloseTo(288);
    expect(feedstockAvailable(DEFAULT_SHARED, "both")).toBeCloseTo(1368);
  });
  test("simple payback", () => {
    expect(simplePayback(1000, 500)).toBe(2);
    expect(simplePayback(1000, 0)).toBeNull();
    expect(simplePayback(1000, -1)).toBeNull();
  });
  test("bedding option figures", () => {
    const r = computeOption(DEFAULT_SHARED, DEFAULT_OPTIONS.bedding);
    expect(r.outputTonnes).toBeCloseTo(288);
    expect(r.revenue).toBeCloseTo(1_440_000);
    expect(r.opex).toBeCloseTo(518_400);
    expect(r.transport).toBeCloseTo(345_600);
    expect(r.netAnnual).toBeCloseTo(576_000);
    expect(r.paybackYears).toBeCloseTo(800_000 / 576_000);
  });
  test("payback range: higher price → shorter payback", () => {
    const r = evaluateOption(DEFAULT_SHARED, DEFAULT_OPTIONS.briquettes);
    expect(r.paybackLow!).toBeLessThan(r.paybackYears!);
    expect(r.paybackHigh!).toBeGreaterThan(r.paybackYears!);
  });
  test("editing an assumption changes result", () => {
    const a = computeOption(DEFAULT_SHARED, DEFAULT_OPTIONS.briquettes).netAnnual;
    const b = computeOption({ ...DEFAULT_SHARED, paddyTonnesPerYear: 1200 }, DEFAULT_OPTIONS.briquettes).netAnnual;
    expect(b).toBeCloseTo(a / 2);
  });
  test("recommendation picks shortest positive payback", () => {
    const results = Object.fromEntries(OPTION_IDS.map((id) => [id, evaluateOption(DEFAULT_SHARED, DEFAULT_OPTIONS[id])])) as any;
    expect(pickRecommended(results)).toBe("briquettes");
    const none = { ...results, briquettes: { ...results.briquettes, paybackYears: null }, biochar: { ...results.biochar, paybackYears: null }, bedding: { ...results.bedding, paybackYears: null } };
    expect(pickRecommended(none)).toBeNull();
  });
});

describe("integrity checks", () => {
  test("fingerprint normalises whitespace and case", () => {
    expect(fingerprint("Hello  World")).toBe(fingerprint(" hello world "));
    expect(fingerprint("a")).not.toBe(fingerprint("b"));
  });
  test("seeded scenario yields three indicators", () => {
    const ind = runIntegrityChecks({
      declaredMembers: SCENARIO.declaredMembers,
      registerMembers: SCENARIO.registerMembers,
      documents: EVIDENCE.filter((e) => e.documentContent).map((e) => ({ id: e.id, title: e.title, content: e.documentContent! })),
      claims: CLAIMS,
    });
    expect(ind).toHaveLength(3);
    expect(ind.find((i) => i.id === "IND-MEMBERS")?.detail).toContain("350");
    expect(ind.find((i) => i.id.startsWith("IND-DUP"))?.relatedIds).toEqual(["E3", "E14"]);
    expect(ind.find((i) => i.id.startsWith("IND-UNSUP"))?.relatedIds).toEqual(["E5"]);
  });
  test("clean input yields none", () => {
    expect(runIntegrityChecks({ declaredMembers: 10, registerMembers: 10, documents: [{ id: "a", title: "", content: "x" }], claims: [{ id: "c", text: "", requiresContract: true, supportingContractIds: ["k"] }] })).toHaveLength(0);
  });
});

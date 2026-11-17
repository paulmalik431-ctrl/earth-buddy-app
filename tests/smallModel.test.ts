import { describe, expect, test } from "bun:test";
import { extractJson, validate, type JsonSchema } from "../supabase/functions/_shared/smallModel";

const flagSchema: JsonSchema = {
  type: "object",
  required: ["summary", "flags", "opportunity"],
  properties: {
    summary: { type: "string" },
    flags: {
      type: "array",
      items: {
        type: "object",
        required: ["kind", "severity", "confidence"],
        properties: {
          kind: { type: "string", enum: ["duplicate", "inconsistency", "missing_evidence", "contradiction", "other"] },
          severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
          confidence: { type: "number" },
        },
      },
    },
    opportunity: {
      type: "object",
      required: ["present", "demand_source_reference"],
      properties: { present: { type: "boolean" }, demand_source_reference: { type: ["string", "null"] } },
    },
  },
};

const good = {
  summary: "Planting record with photo and GPS; follow-up not yet due.",
  flags: [{ kind: "missing_evidence", severity: "low", confidence: 0.7 }],
  opportunity: { present: false, demand_source_reference: null },
};

describe("extractJson", () => {
  test("plain JSON", () => expect(extractJson(JSON.stringify(good))).toEqual(good));
  test("fenced JSON", () => expect(extractJson("```json\n" + JSON.stringify(good) + "\n```")).toEqual(good));
  test("JSON after chatter, with braces inside strings", () => {
    const o = { summary: "a {tricky} \"quoted\" string", flags: [], opportunity: { present: false, demand_source_reference: null } };
    expect(extractJson("Here you go: " + JSON.stringify(o) + " thanks")).toEqual(o);
  });
  test("no JSON throws", () => expect(() => extractJson("I cannot help with that.")).toThrow());
});

describe("validate", () => {
  test("accepts a valid object", () => expect(validate(good, flagSchema)).toEqual([]));
  test("catches a missing key", () => {
    const { summary: _s, ...rest } = good;
    expect(validate(rest, flagSchema)).toContain("$.summary: missing");
  });
  test("catches an enum the model made up", () => {
    const bad = { ...good, flags: [{ kind: "fraud", severity: "low", confidence: 0.9 }] };
    expect(validate(bad, flagSchema).join(" ")).toContain("not in");
  });
  test("catches a wrong type", () => {
    const bad = { ...good, opportunity: { present: "no", demand_source_reference: null } };
    expect(validate(bad, flagSchema).join(" ")).toContain("expected boolean");
  });
  test("allows null where the schema allows it", () => {
    expect(validate({ ...good, opportunity: { present: true, demand_source_reference: "Order from Kisumu Briquettes" } }, flagSchema)).toEqual([]);
  });
});

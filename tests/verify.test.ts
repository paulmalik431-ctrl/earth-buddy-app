import { describe, expect, test } from "bun:test";
import { collectSseText, countObjects, parseSamOutput } from "../supabase/functions/_shared/sam-parse";
import { daysBetween, decide, type SparkObservation } from "../supabase/functions/_shared/verify-rules";

const DOC_EXAMPLE =
  "<0f>0<|box;x1=353;y1=382;x2=453;y2=427;w=537;h=561|><|mask;x=0;y=0;data=46,101,~abc|>,1<|box;x1=260;y1=382;x2=340;y2=427;w=537;h=561|><|mask;x=0;y=0;data=46,81,~def|>";

describe("SAM 3.1 output parser", () => {
  test("parses the documented two-object example", () => {
    const frames = parseSamOutput(DOC_EXAMPLE);
    expect(frames).toHaveLength(1);
    expect(frames[0].frame).toBe(0);
    expect(frames[0].boxes).toHaveLength(2);
    expect(frames[0].boxes[0]).toEqual({ id: 0, x1: 353, y1: 382, x2: 453, y2: 427, w: 537, h: 561, c: null });
    expect(countObjects(frames)).toBe(2);
  });
  test("reads confidence and drops low-confidence detections", () => {
    const t = "<0f>0<|box;x1=1;y1=2;x2=3;y2=4;w=10;h=10;c=0.92|><|mask;x=0;y=0;data=2,2,!z|>,4<|box;x1=5;y1=5;x2=6;y2=6;w=10;h=10;c=0.31|><|mask;x=0;y=0;data=2,2,!z|>";
    const f = parseSamOutput(t);
    expect(f[0].boxes.map((b) => b.id)).toEqual([0, 4]);
    expect(f[0].boxes[0].c).toBeCloseTo(0.92);
    expect(countObjects(f)).toBe(1);
  });
  test("no matches is an empty result, not an error", () => {
    expect(parseSamOutput("")).toEqual([]);
    expect(countObjects(parseSamOutput(""))).toBe(0);
    expect(countObjects(parseSamOutput("<0f>"))).toBe(0);
  });
  test("multi-frame video output keeps frames apart", () => {
    const t = "<0f>0<|box;x1=1;y1=1;x2=2;y2=2;w=9;h=9|>\n<1f>0<|box;x1=1;y1=1;x2=2;y2=2;w=9;h=9|>,2<|box;x1=3;y1=3;x2=4;y2=4;w=9;h=9|>";
    const f = parseSamOutput(t);
    expect(f.map((x) => x.boxes.length)).toEqual([1, 2]);
    expect(countObjects(f)).toBe(1);
  });
  test("collects text from a server-sent-event stream", () => {
    const sse = [
      'data: {"type":"response.output_text.delta","delta":"<0f>0<|box;x1=1;"}',
      'data: {"type":"response.output_text.delta","delta":"y1=1;x2=2;y2=2;w=9;h=9|>"}',
      "data: [DONE]",
    ].join("\n");
    expect(collectSseText(sse)).toBe("<0f>0<|box;x1=1;y1=1;x2=2;y2=2;w=9;h=9|>");
  });
});

const base: SparkObservation = {
  sapling_in_planting_photo: "yes", sapling_in_followup_photo: "yes", same_site: "yes",
  tree_alive_at_followup: "yes", possibly_ai_generated_or_edited: false, confidence: 0.9, notes: "",
};

describe("ECO Verify decision rules", () => {
  test("clean planting with no follow-up yet is consistent", () => {
    const r = decide({ samCountPlanting: 1, samCountFollowup: null, daysBetweenPhotos: null,
      spark: { ...base, sapling_in_followup_photo: null, same_site: null, tree_alive_at_followup: null } });
    expect(r.recommendation).toBe("consistent");
  });
  test("clean 30-day follow-up is consistent", () => {
    expect(decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 30, spark: base }).recommendation).toBe("consistent");
  });
  test("no sapling found by SAM is unresolved, not contradicted", () => {
    const r = decide({ samCountPlanting: 0, samCountFollowup: null, daysBetweenPhotos: null, spark: { ...base, same_site: null, tree_alive_at_followup: null, sapling_in_followup_photo: null } });
    expect(r.recommendation).toBe("unresolved");
    expect(r.reasons[0]).toContain("SAM 3.1");
  });
  test("confident different-site follow-up is contradicted", () => {
    const r = decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 31, spark: { ...base, same_site: "no" } });
    expect(r.recommendation).toBe("contradicted");
  });
  test("low-confidence different-site is only unresolved", () => {
    const r = decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 31, spark: { ...base, same_site: "no", confidence: 0.5 } });
    expect(r.recommendation).toBe("unresolved");
  });
  test("dead tree at follow-up is contradicted when confident", () => {
    expect(decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 30, spark: { ...base, tree_alive_at_followup: "no" } }).recommendation).toBe("contradicted");
  });
  test("too-early follow-up is unresolved", () => {
    const r = decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 3, spark: base });
    expect(r.recommendation).toBe("unresolved");
    expect(r.reasons.join(" ")).toContain("3 days");
  });
  test("possible AI-generated photo is unresolved", () => {
    expect(decide({ samCountPlanting: 1, samCountFollowup: 1, daysBetweenPhotos: 30, spark: { ...base, possibly_ai_generated_or_edited: true } }).recommendation).toBe("unresolved");
  });
  test("daysBetween", () => {
    expect(daysBetween("2026-09-01T10:00:00Z", "2026-10-01T09:00:00Z")).toBe(29);
    expect(daysBetween("2026-09-01T10:00:00Z", null)).toBeNull();
  });
});

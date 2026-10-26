# Meta Global AI Developer Hackathon — what was built here

Track: Startup · Entrant: Miskel (solo) · Event: Oct 26 – Nov 4, 2026

ECO (Earth Buddy) was live before the hackathon. Everything below was built during the event,
starting from commit `00346e6` ("Added ECO ops admin panel"). Anything not listed here existed before.

## New during the hackathon

| What | Where | Meta model |
|---|---|---|
| Meta Model API client (one key, Standard-mode models only) | `supabase/functions/_shared/meta.ts` | all |
| SAM 3.1 output parser (boxes, confidence, streaming) | `supabase/functions/_shared/sam-parse.ts` | SAM 3.1 |
| Verification rules (AI observes, rules decide, human approves) | `supabase/functions/_shared/verify-rules.ts` | — |
| ECO Verify edge function | `supabase/functions/eco-verify/index.ts` | SAM 3.1 + Muse Spark 1.3 |
| Append-only results table | `supabase/migrations/20261026190000_eco_verify_results.sql` | — |
| Reviewer screen: "Meta check" column, photos with SAM boxes | `src/features/ops/VerifyPanel.tsx`, `src/pages/OpsAdmin.tsx` | — |
| AI evidence check moved to Muse Spark | `supabase/functions/ops-ai-check/index.ts` | Muse Spark 1.3 |
| Unit tests (parser + rules) | `tests/verify.test.ts` | — |

## How ECO Verify works

1. A person plants a tree in the app: GPS, photo, time (existing flow).
2. 30 days later they send a follow-up photo from the same spot (existing flow).
3. A reviewer presses **Meta check** in ECO Admin → Activities → Tree plantings.
4. **SAM 3.1** looks for "sapling" in both photos and returns boxes with confidence.
5. **Muse Spark 1.3** sees both photos and answers fixed questions: is a sapling there, same site, still alive, signs of editing — "unclear" when unsure.
6. Pure, tested rules turn that into **Consistent**, **Needs a look** or **Contradicted**, with plain reasons.
7. The reviewer decides. The check is saved append-only and never moves points or changes status.

## Run it

```bash
bun test tests/                 # parser + rules, no network
```

Edge functions need the secret `MODEL_API_KEY` (Meta Model API, Standard mode).

## Responsible AI

- Standard-mode models only; `-contributor` models are refused in code.
- The model never accuses: ambiguous evidence is "Needs a look", and only confident observations count against a claim.
- Humans approve. Results are append-only, so every check is auditable.

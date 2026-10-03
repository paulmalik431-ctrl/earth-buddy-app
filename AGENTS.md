
- Climate Opportunity Intelligence (/intelligence) is self-contained under src/features/intelligence with localStorage-only persistence and its AI call in the intelligence-brief edge function — keeps the live app, database and token logic untouched.
- Pure-logic unit tests live in tests/ and run with `bun test tests/` — no extra test dependency added to the live app.

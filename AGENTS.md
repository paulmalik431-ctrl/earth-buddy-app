
- Climate Opportunity Intelligence (/intelligence) is self-contained under src/features/intelligence with localStorage-only persistence and its AI call in the intelligence-brief edge function — keeps the live app, database and token logic untouched.
- Pure-logic unit tests live in tests/ and run with `bun test tests/` — no extra test dependency added to the live app.
- ECO Admin (ops) lives in /admin/ops (src/pages/OpsAdmin.tsx, src/features/ops) on new ops_* tables only; permissions are enforced by RLS and ops_has_role()/ops_can_review() SECURITY DEFINER checks (existing user_roles 'admin' counts as administrator) — keeps the live app's tables and the legacy /admin withdrawals screen untouched.
- ops_events is append-only (trigger blocks update/delete/truncate); corrections go through ops_admin_correct_event, which appends — preserves an audit trail nobody can rewrite.
- AI checks (ops-ai-check function) run with the reviewer's own token, scrub emails/phones, and only write ops_flags/ops_opportunities — the database refuses verification without a signed-in human reviewer.

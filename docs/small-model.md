# ECO's AI: small and open by design

## What decides a payout

Verification decisions do not use AI.

- **Tree planting** (`submit_planting`, `submit_planting_followup`): a photo must carry valid GPS; a photo already used by anyone is refused (SHA-256 of the file); a follow-up photo is required after 30 days, must differ from the first and must be taken within 50 m of the planting.
- **Operations records** (`/admin/ops`): rule-based duplicate flags; an open critical flag blocks verification; only a signed-in human reviewer can verify; every change is written to an append-only audit log.

## Where AI helps

Two optional features call a model. Neither can change a record's status.

- **Run AI check** (`ops-ai-check`): reads one record and up to 40 similar ones (emails and phone numbers removed) and suggests flags for the reviewer: duplicates, inconsistencies, missing evidence, contradictions.
- **Climate Opportunity Intelligence** (`intelligence-brief`): writes a short decision brief from sample cooperative data.

Both use a small open-weight model through `_shared/smallModel.ts`. The default is **Qwen2.5-7B-Instruct** (Apache-2.0, about 7.6 billion parameters). Quantised to 4 bits it is about 4.7 GB and runs on an ordinary CPU server, so record data stays on ECO's own machine rather than going to a third-party AI company. Output is held to a JSON schema, checked, and retried once if malformed.

## Run the model

On a server with at least 8 GB of RAM (16 GB is more comfortable), using llama.cpp:

```sh
# 1. Get llama.cpp and the model (Q4_K_M GGUF, two files) from huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF
./llama-server -m qwen2.5-7b-instruct-q4_k_m-00001-of-00002.gguf \
  --host 0.0.0.0 --port 8080 -c 8192 --api-key "<long random string>"
```

Or with Ollama: `ollama pull qwen2.5:7b-instruct` and `ollama serve` (the OpenAI-compatible API is at `http://<host>:11434/v1`).

Then set the Supabase secrets and redeploy the two functions:

```sh
supabase secrets set SMALL_MODEL_URL=http://<host>:8080/v1 SMALL_MODEL_NAME=qwen2.5-7b-instruct SMALL_MODEL_KEY=<the api key>
supabase functions deploy ops-ai-check intelligence-brief
```

Put the server behind HTTPS or a private network before production use. `LOVABLE_API_KEY` is no longer used by these functions.

## Next steps

- Replace SHA-256 duplicate checks with a perceptual hash, so resized or recompressed copies of a photo are caught too (no model needed).
- A tiny on-device image classifier ("is there a seedling in this photo?") so a planter gets feedback offline, before upload.
- Publish accuracy on real field data from partner pilots.

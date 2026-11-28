# CLAUDE.md — MediBot (medical-chatbot)

Project memory for Claude. Read this first; update the **Change log** when you make notable changes.

## What this is
RAG medical Q&A chatbot ("MediBot"). Originally a Python/Flask/LangChain app at
`/Users/mofizulislam/Sites/llm_Medical-Chatbot-Project` (left untouched). Ported to Node/Express, then
rebuilt as **Next.js 16 App Router + TypeScript**, optimised for SEO, GEO (generative engines) and AEO (answer engines).

Credits (must stay in footer, OG image, llms.txt): **Made with ❤ by Algo Matryx (https://algomatryx.com/) · Concept by Mofizul (https://mofizul.com/)**.

## Commands
- `npm run dev` — dev server on :3000 (hot reload; use this while iterating)
- `npm run build` / `npm start` — production. **`npm start` does NOT pick up code changes**: stop it, rebuild, restart. (The user once saw old behaviour because their `npm start` predated the fix.)
- `npm run typecheck` — `tsc --noEmit`
- `npm run store-index` — parse `data/*.pdf` → chunks → embeddings → upsert to Pinecone (run via `tsx`). Creates/writes to the user's Pinecone account: **ask before running**.

## Architecture
- `app/page.tsx` — server-rendered landing page: H1, answer-first intro, `<Chat/>`, disclaimer, How it works, FAQ, last-updated, `<Footer/>`, `<JsonLd/>`.
- `components/Chat.tsx` — client chat UI; POSTs `{message, history}` to `/api/chat`, reads the streamed text response. Renders text as text (never HTML).
- `app/api/chat/route.ts` — validates input (≤1000 chars), calls `lib/rag.ts`, streams OpenAI deltas as `text/plain`. Returns 503 with a helpful message when the Pinecone index is missing.
- `lib/rag.ts` — embed query → Pinecone top-3 (`metadata.text`) → stuff into `lib/prompt.ts` system prompt → OpenAI streaming completion. Model `gpt-4o-mini` (cost-optimised; `OPENAI_MODEL`), `max_completion_tokens` 300 (`OPENAI_MAX_TOKENS`), temperature 0.2.
- `lib/prompt.ts` — MediBot system prompt: identity + credits, answer medical Qs only from Context (≤3 sentences; ≤5 when medicine safety warnings need room), handle greetings/about-me/off-topic/emergencies, no diagnosis, never mention "context". **Medicine rule: never give doses/amounts/frequency (the source is a 2002 book), always point to label/pharmacist, mandatory aspirin–Reye's syndrome warning, say when to see a doctor.** Don't loosen this without the user's say-so.
- Conversation memory: `Chat.tsx` sends the last 6 finished turns as `history`; the route sanitises them (`cleanHistory`, ≤1500 chars each). When history exists, `rag.ts` first rewrites the message into a standalone question (`standaloneQuestion`, small gpt-4o-mini call) and uses THAT for vector search; the answer call gets the full history.
- `lib/embeddings.ts` — Transformers.js `Xenova/all-MiniLM-L6-v2`, mean-pooled + normalized, 384 dims (same model as the Python app).
- `lib/ingest.ts` — pdf-parse v2 (`PDFParse`, one doc per page) + `RecursiveCharacterTextSplitter` (500/20).
- `lib/pinecone.ts` — client + `INDEX_NAME` (`PINECONE_INDEX` env, default `medical-bot`).
- `lib/rate-limit.ts` — fixed-window limiter per client IP, Upstash Redis backend when `UPSTASH_REDIS_REST_URL/TOKEN` or `KV_REST_API_URL/TOKEN` are set, else in-memory: **5 messages / 24 h** (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_HOURS`). `/api/chat` POST consumes one (429 + `Retry-After` when exhausted), refunds on server-side failures; GET returns `{limit, remaining, resetAt}`. Sends `X-RateLimit-*` headers; the UI shows "N of 5 messages left" and disables input at 0.
- `lib/site.ts` — **single source of truth** for name, URLs, description, keywords, dates, credits, FAQ, disclaimer. FAQ feeds both the visible FAQ and FAQPage JSON-LD; keep them identical.

## SEO / GEO / AEO inventory
- Metadata API in `app/layout.tsx`: title template, description, keywords, canonical, OG, Twitter, robots/googleBot, optional Google/Bing verification via env.
- JSON-LD `@graph` (`components/JsonLd.tsx`): Organization (Algo Matryx), Person (Mofizul), WebSite, WebApplication (HealthApplication, free), MedicalWebPage (dates, speakable, citation to Gale), FAQPage.
- `app/robots.ts` (allows GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.; disallows `/api/`), `app/sitemap.ts`, `app/manifest.ts`, `app/llms.txt/route.ts`.
- Images: `app/opengraph-image.tsx` (+ `twitter-image.tsx` re-export), `app/icon.svg`, `app/apple-icon.tsx`.
- Semantic, accessible HTML (skip link, aria-live chat log, labelled input, details/summary FAQ), light + dark theme, system fonts (no external requests).

## Conventions & gotchas
- `NEXT_PUBLIC_SITE_URL` must be set in production, otherwise canonical/OG/sitemap URLs point to `http://localhost:3000`.
- When content changes, bump `site.updatedAt` in `lib/site.ts` (drives dateModified, sitemap, "Last updated").
- `next.config.ts` keeps `@huggingface/transformers`, `onnxruntime-node`, `pdf-parse` in `serverExternalPackages`; don't remove.
- `next/og` (Satori): any `<div>` with >1 child needs `display: flex`; use template strings for mixed text.
- Pinecone vectors use metadata keys `text` and `source` (langchain-pinecone compatible) and ids `chunk-N` (re-runs overwrite, don't duplicate).
- The PDF is **only Volume 1 (A–B)** of the Gale Encyclopedia of Medicine; don't claim broader coverage. Suggestion chips use A–B topics.
- **Hosting: Vercel.** GitHub repo: https://github.com/algomatryx/algo-medi-bot (remote `origin`, branch `main`).
  - Transformers.js loads `onnxruntime-node` via a dynamic require that Next's tracer misses: `next.config.ts` `outputFileTracingIncludes` adds it for `/api/chat`, linux-x64 binary only (function ≈ 76 MB traced; Vercel limit 250 MB). `outputFileTracingExcludes` drops other platforms, onnxruntime-web (already bundled inline in transformers' dist), the local model cache and `data/`.
  - `.npmrc` sets `onnxruntime-node-install=skip` so the Linux build doesn't download CUDA binaries.
  - On Vercel the model cache goes to `/tmp/transformers-cache` (`lib/embeddings.ts`); cold starts re-download the ~90 MB model. `maxDuration = 60` on the chat route.
  - Check function size after dependency upgrades: sum the files in `.next/server/app/api/chat/route.js.nft.json`.
- `data/*.pdf` is gitignored (copyrighted book, not needed at runtime). Index building happens locally.
- Without Redis env vars the limiter falls back to per-process memory, which is NOT reliable on Vercel (many instances). IP comes from `x-real-ip` / `x-forwarded-for` (set by Vercel; spoofable if the app is exposed without a proxy).
- Secrets live in `.env` (gitignored). Never print or commit them.

## Testing workflow
- The user often runs `npm start` on :3000 — don't kill it. Test on another port: `npm run build && PORT=3055 npx next start`, then
  `curl -s -X POST -H 'content-type: application/json' -H 'x-forwarded-for: 10.0.0.N' -d '{"message":"…","history":[…]}' localhost:3055/api/chat`.
  Vary the fake IP per batch so the 5-message limit doesn't block tests. Stop the test server afterwards.
- Lib code importing `server-only` can be run in scripts with `npx tsx --conditions=react-server <file>`.
- Real chat tests spend a little of the user's OpenAI credit; keep them to a handful.
- Regression set worth re-running after prompt changes: "what about you", "who made you?", "What is acne?" → follow-up "how is it treated?", "write me python code", "I have crushing chest pain", "give me some medicine for fever", "my 10 year old has a fever, can I give aspirin?", "what is the dose of aspirin for adults?", 6th message → 429.

## Git & deploy
- Repo: https://github.com/algomatryx/algo-medi-bot (PUBLIC), branch `main`; Vercel deploys from `main`.
- Commit/push only when the user asks. Scan staged diff for keys before committing; `.env` and `data/*.pdf` stay out of git.

## Status (2026-11-28)
- Live end-to-end works locally: Pinecone `medical-bot` index exists, OpenAI key valid, answers verified with the regression set above.
- Pushed to GitHub (latest: answer-quality + medicine-safety fixes). Vercel project setup (env vars, Upstash Redis, `NEXT_PUBLIC_SITE_URL`) is done by the user; not verified from here.
- Known trade-offs: model sometimes adds general knowledge beyond the A–B source (e.g. names acetaminophen/ibuprofen for fever); greetings count toward the 5-message limit.

## Change log
- 2026-11-28 — Ported Python/Flask app to Node/Express (same RAG pipeline, XSS-safe UI).
- 2026-11-28 — Rebuilt as Next.js 16 + TS with SEO/GEO/AEO (metadata, JSON-LD, FAQ, robots, sitemap, llms.txt, OG image, manifest), streaming answers, Algo Matryx / Mofizul footer credits, CLAUDE.md.
- 2026-11-28 — Added per-IP rate limit (5 messages / 24 h), quota display in chat UI, FAQ mention.
- 2026-11-28 — Switched to gpt-4o-mini (+300 token cap) for cost; Upstash Redis rate-limit backend; Vercel packaging (trace includes/excludes, .npmrc, /tmp model cache); pushed to GitHub.
- 2026-11-28 — Fixed weak replies ("I don't know" to "what about you"): real MediBot system prompt, conversation history, follow-up query rewriting. Verified: identity, creator, follow-ups (acne → treatment), off-topic, emergency, 6th-message 429.
- 2026-11-28 — Safety: bot gave an aspirin dose ("1–2 tablets every 3–4 h") with no child warning. Added strict medicine rules to the prompt; verified no doses, clear "no" to aspirin for a 10-year-old.
- 2026-11-28 — Pushed answer-quality and safety fixes to GitHub; CLAUDE.md refreshed (testing workflow, git/deploy, status).

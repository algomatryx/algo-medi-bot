# MediBot – AI Medical Chatbot (Next.js)

A retrieval-augmented (RAG) medical Q&A chatbot, SEO/GEO/AEO-optimised, built with Next.js.

- **Next.js 16 (App Router)**: server-rendered page with the chat UI and the `/api/chat` streaming endpoint
- **Transformers.js** runs `all-MiniLM-L6-v2` locally for 384-dim embeddings
- **Pinecone** stores the embedded chunks of `data/Medical_book.pdf` (Gale Encyclopedia of Medicine, 2nd ed., Vol. 1 A–B)
- **OpenAI** (`gpt-4o-mini` by default, max 300 output tokens) streams the answer from the top 3 retrieved chunks

Made with ❤ by [Algo Matryx](https://algomatryx.com/) · Concept by [Mofizul](https://mofizul.com/)

## Setup

Requires Node.js 20.9+.

```bash
npm install
cp .env.example .env   # add Pinecone + OpenAI keys and NEXT_PUBLIC_SITE_URL
npm run store-index    # one-time: build the "medical-bot" Pinecone index (~5.8k vectors)
npm run dev            # http://localhost:3000
```

Production: `npm run build && npm start`.

## SEO / GEO / AEO

| What | Where |
|---|---|
| Title, description, canonical, Open Graph, Twitter, robots, verification | `app/layout.tsx` (Metadata API) |
| JSON-LD: Organization, Person, WebSite, WebApplication, MedicalWebPage, FAQPage | `components/JsonLd.tsx` |
| Visible FAQ that matches the FAQPage schema, answer-first intro, speakable | `app/page.tsx`, `lib/site.ts` |
| `robots.txt` (AI crawlers explicitly allowed), `sitemap.xml`, `manifest.webmanifest` | `app/robots.ts`, `app/sitemap.ts`, `app/manifest.ts` |
| `llms.txt` for LLMs / generative engines | `app/llms.txt/route.ts` |
| Generated OG/Twitter image, favicon, Apple icon | `app/opengraph-image.tsx`, `app/icon.svg`, `app/apple-icon.tsx` |

All site copy, URLs and FAQ live in `lib/site.ts`.

## Rate limit

Each visitor (by IP) can send **5 messages per 24 hours** (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_HOURS`).
Counts are stored in Upstash Redis when configured (required on Vercel), otherwise in process memory.

## Deploy to Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, defaults are fine).
2. Add environment variables: `OPENAI_API_KEY`, `PINECONE_API_KEY`, `NEXT_PUBLIC_SITE_URL` (your production URL).
3. Add **Upstash for Redis** from the Vercel Marketplace (Storage tab) and connect it to the project, so the 5-message limit is enforced across all serverless instances.
4. Build the Pinecone index once from your machine: `npm run store-index` (the PDF in `data/` isn't in git).

Notes: the embedding model (~90 MB) downloads to `/tmp` on a cold start, so the first question after
idle takes a few extra seconds. `next.config.ts` trims `onnxruntime-node` to the linux-x64 binary
(function ≈ 75 MB) and `.npmrc` skips its CUDA download.

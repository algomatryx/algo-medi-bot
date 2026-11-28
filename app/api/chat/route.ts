import { streamAnswer, type Turn } from "@/lib/rag";
import { INDEX_NAME } from "@/lib/pinecone";
import { clientKey, consume, limitHeaders, peek, refund } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // cold start may download the embedding model

const MAX_LEN = 1000;
const MAX_HISTORY = 6; // last 3 exchanges
const MAX_HISTORY_LEN = 1500; // chars per earlier turn

/** Keep only well-formed recent turns from the client (never trust it blindly). */
function cleanHistory(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t): t is Turn =>
      !!t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string" && t.content.trim() !== "")
    .slice(-MAX_HISTORY)
    .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_HISTORY_LEN) }));
}
const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers } });

/** Current rate-limit status for this visitor (used by the UI on load). */
export async function GET(req: Request) {
  const s = await peek(clientKey(req));
  return Response.json(
    { limit: s.limit, remaining: s.remaining, resetAt: s.resetAt },
    { headers: { "Cache-Control": "no-store", ...limitHeaders(s) } },
  );
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { message?: unknown; history?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return text("Missing 'message'.", 400);
  if (message.length > MAX_LEN) return text(`Please keep questions under ${MAX_LEN} characters.`, 413);

  const key = clientKey(req);
  const quota = await consume(key);
  const headers = limitHeaders(quota);
  if (!quota.allowed) {
    const retryAfter = Math.max(1, Math.ceil((quota.resetAt - Date.now()) / 1000));
    return text(
      `You've reached the limit of ${quota.limit} messages. Please try again later.`,
      429,
      { ...headers, "Retry-After": String(retryAfter) },
    );
  }

  let completion;
  try {
    completion = await streamAnswer(message, cleanHistory(body?.history));
  } catch (err) {
    console.error(err);
    await refund(key).catch(() => {}); // our failure shouldn't cost the visitor a message
    const h = limitHeaders(await peek(key).catch(() => quota));
    if ((err as Error)?.name === "PineconeNotFoundError") {
      return text(`The "${INDEX_NAME}" knowledge base isn't built yet. Run "npm run store-index" first.`, 503, h);
    }
    return text("Sorry, something went wrong. Please try again.", 500, h);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
        }
      } catch (err) {
        console.error(err);
        controller.enqueue(encoder.encode("\n[Answer interrupted. Please try again.]"));
      } finally {
        controller.close();
      }
    },
    cancel() {
      completion.controller.abort();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...headers },
  });
}

import "server-only";
import OpenAI from "openai";
import { embedQuery } from "./embeddings";
import { INDEX_NAME, pinecone } from "./pinecone";
import { systemPrompt } from "./prompt";

const TOP_K = 3;
// gpt-4o-mini: ~16x cheaper than gpt-4o and plenty for 3-sentence answers grounded in retrieved context.
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const MAX_TOKENS = Number(process.env.OPENAI_MAX_TOKENS) || 300; // caps output cost per answer

let openai: OpenAI | undefined;

/** Retrieve top-k chunks, "stuff" them into the system prompt, and stream the LLM answer. */
export async function streamAnswer(question: string) {
  const vector = await embedQuery(question);
  const { matches = [] } = await pinecone().index(INDEX_NAME).query({ vector, topK: TOP_K, includeMetadata: true });
  const context = matches.map((m) => String(m.metadata?.text ?? "")).join("\n\n");

  openai ??= new OpenAI();
  return openai.chat.completions.create({
    model: MODEL,
    stream: true,
    max_completion_tokens: MAX_TOKENS,
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt.replace("{context}", context) },
      { role: "user", content: question },
    ],
  });
}

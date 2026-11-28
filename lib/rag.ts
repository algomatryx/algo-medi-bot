import "server-only";
import OpenAI from "openai";
import { embedQuery } from "./embeddings";
import { INDEX_NAME, pinecone } from "./pinecone";
import { systemPrompt } from "./prompt";

const TOP_K = 3;
// gpt-4o-mini: ~16x cheaper than gpt-4o and plenty for 3-sentence answers grounded in retrieved context.
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const MAX_TOKENS = Number(process.env.OPENAI_MAX_TOKENS) || 300; // caps output cost per answer

export type Turn = { role: "user" | "assistant"; content: string };

let openai: OpenAI | undefined;

/**
 * Retrieve top-k chunks, "stuff" them into the system prompt, and stream the LLM answer.
 * `history` = earlier turns (already trimmed by the caller) so follow-ups like "what about…" work.
 */
export async function streamAnswer(question: string, history: Turn[] = []) {
  openai ??= new OpenAI();
  const searchText = history.length ? await standaloneQuestion(question, history) : question;

  const vector = await embedQuery(searchText);
  const { matches = [] } = await pinecone().index(INDEX_NAME).query({ vector, topK: TOP_K, includeMetadata: true });
  const context = matches.map((m) => String(m.metadata?.text ?? "")).join("\n\n");

  return openai.chat.completions.create({
    model: MODEL,
    stream: true,
    max_completion_tokens: MAX_TOKENS,
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt.replace("{context}", context) },
      ...history,
      { role: "user", content: question },
    ],
  });
}

/**
 * Rewrite a follow-up ("how is it treated?") into a self-contained search query ("How is acne treated?")
 * so vector search finds the right passages. Tiny non-streaming call; falls back to the raw question.
 */
async function standaloneQuestion(question: string, history: Turn[]): Promise<string> {
  try {
    const transcript = history.slice(-4).map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`).join("\n");
    const res = await openai!.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 60,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Rewrite the user's latest message as a standalone question that can be understood without the conversation, " +
            "resolving words like 'it', 'that', 'what about'. If it is already standalone, or is small talk, return it unchanged. " +
            "Output only the question.",
        },
        { role: "user", content: `Conversation:\n${transcript}\n\nLatest message: ${question}` },
      ],
    });
    return res.choices[0]?.message?.content?.trim() || question;
  } catch {
    return question;
  }
}

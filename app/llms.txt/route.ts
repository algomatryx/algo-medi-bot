import { disclaimer, faqs, site } from "@/lib/site";

export const dynamic = "force-static";

/** llms.txt (https://llmstxt.org): a plain-markdown summary for LLMs and generative engines (GEO). */
export function GET() {
  const body = `# ${site.name}

> ${site.description}

${site.name} is built by [${site.builder.name}](${site.builder.url}), concept by [${site.concept.name}](${site.concept.url}).

## Key facts

- Type: free web-based AI medical chatbot (no sign-up)
- Knowledge source: The Gale Encyclopedia of Medicine, Second Edition, Volume 1 (topics A–B)
- Method: retrieval-augmented generation — local all-MiniLM-L6-v2 embeddings, Pinecone vector search (top 3 passages), OpenAI GPT answer
- Answer style: three sentences maximum; says "I don't know" when the source lacks the answer
- Last updated: ${site.updatedAt}

## Disclaimer

${disclaimer}

## FAQ

${faqs.map(({ q, a }) => `### ${q}\n\n${a}`).join("\n\n")}

## Pages

- [Home and chat](${site.url}/): ask MediBot a health question
- [How it works](${site.url}/#how-it-works)
- [FAQ](${site.url}/#faq)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

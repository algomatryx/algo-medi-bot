import "dotenv/config";
import { loadPdfFiles, textSplit } from "../lib/ingest";
import { embedTexts } from "../lib/embeddings";
import { INDEX_NAME, pinecone } from "../lib/pinecone";

const BATCH_SIZE = 64;

const pages = await loadPdfFiles("data/");
const chunks = await textSplit(pages);
console.log(`Loaded ${pages.length} pages -> ${chunks.length} chunks`);

const pc = pinecone();
const { indexes = [] } = await pc.listIndexes();
if (!indexes.some((i) => i.name === INDEX_NAME)) {
  await pc.createIndex({
    name: INDEX_NAME,
    dimension: 384,
    metric: "cosine",
    spec: { serverless: { cloud: "aws", region: "us-east-1" } },
    waitUntilReady: true,
  });
  console.log(`Created index "${INDEX_NAME}"`);
}
const index = pc.index(INDEX_NAME);

// Deterministic ids => re-running overwrites instead of duplicating.
// "text"/"source" metadata keys match langchain-pinecone, so the Python app can read this index too.
for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
  const batch = chunks.slice(i, i + BATCH_SIZE);
  const vectors = await embedTexts(batch.map((c) => c.pageContent));
  await index.upsert({
    records: batch.map((c, j) => ({
      id: `chunk-${i + j}`,
      values: vectors[j],
      metadata: { text: c.pageContent, source: c.metadata.source },
    })),
  });
  process.stdout.write(`\rUpserted ${Math.min(i + BATCH_SIZE, chunks.length)}/${chunks.length}`);
}
console.log("\nDone.");

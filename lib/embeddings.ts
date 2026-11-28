import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

// Serverless (Vercel) file systems are read-only except /tmp: cache the downloaded model there.
if (process.env.VERCEL || process.env.TRANSFORMERS_CACHE_DIR) {
  env.cacheDir = process.env.TRANSFORMERS_CACHE_DIR || "/tmp/transformers-cache";
}

/**
 * Local sentence-transformers/all-MiniLM-L6-v2 embeddings (384 dims, mean-pooled, normalized).
 * Same model as the original Python app, so Pinecone indexes are interchangeable.
 */
let extractor: Promise<FeatureExtractionPipeline> | undefined;

function getExtractor() {
  extractor ??= pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "fp32" });
  return extractor;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const output = await (await getExtractor())(texts, { pooling: "mean", normalize: true });
  return output.tolist() as number[][];
}

export async function embedQuery(text: string): Promise<number[]> {
  return (await embedTexts([text]))[0];
}

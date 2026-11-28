import { Pinecone } from "@pinecone-database/pinecone";

export const INDEX_NAME = process.env.PINECONE_INDEX || "medical-bot";

let client: Pinecone | undefined;
export function pinecone() {
  client ??= new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
  return client;
}

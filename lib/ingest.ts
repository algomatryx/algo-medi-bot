import fs from "node:fs/promises";
import path from "node:path";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export type Doc = { pageContent: string; metadata: { source: string } };

/** One document per PDF page for every PDF in `dir` (mirrors DirectoryLoader + PyPDFLoader). */
export async function loadPdfFiles(dir: string): Promise<Doc[]> {
  const files = (await fs.readdir(dir)).filter((f) => f.toLowerCase().endsWith(".pdf"));
  const docs: Doc[] = [];
  for (const file of files) {
    const source = path.join(dir, file);
    const parser = new PDFParse({ data: await fs.readFile(source) });
    try {
      const { pages } = await parser.getText();
      for (const page of pages) docs.push({ pageContent: page.text, metadata: { source } });
    } finally {
      await parser.destroy();
    }
  }
  return docs;
}

/** ~500-char chunks with 20-char overlap. */
export async function textSplit(docs: Doc[]): Promise<Doc[]> {
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 20 });
  const chunks: Doc[] = [];
  for (const doc of docs) {
    for (const text of await splitter.splitText(doc.pageContent)) {
      if (text.trim()) chunks.push({ pageContent: text, metadata: { ...doc.metadata } });
    }
  }
  return chunks;
}

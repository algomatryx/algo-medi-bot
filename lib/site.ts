/** Single source of truth for site identity, used by metadata, JSON-LD, sitemap, llms.txt, OG image. */
export const site = {
  name: "MediBot",
  title: "MediBot – AI Medical Chatbot for Health Questions",
  shortDescription: "Free AI medical chatbot that answers health questions from the Gale Encyclopedia of Medicine.",
  description:
    "MediBot is a free AI medical chatbot that answers questions about diseases, symptoms, treatments and medications using retrieval-augmented generation (RAG) over the Gale Encyclopedia of Medicine. Get short, sourced, plain-English answers instantly.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  locale: "en_US",
  keywords: [
    "medical chatbot",
    "AI medical assistant",
    "health questions",
    "symptom information",
    "disease information",
    "medical encyclopedia AI",
    "RAG chatbot",
    "free medical chatbot",
  ],
  themeColor: "#0f766e",
  publishedAt: "2025-06-23",
  updatedAt: "2026-11-28",
  builder: { name: "Algo Matryx", url: "https://algomatryx.com/" },
  concept: { name: "Mofizul", url: "https://mofizul.com/" },
} as const;

/** FAQ shown on the page AND emitted as FAQPage JSON-LD (keep them identical for AEO). */
export const faqs: { q: string; a: string }[] = [
  {
    q: "What is MediBot?",
    a: "MediBot is a free AI medical chatbot. It answers general health questions by searching a medical encyclopedia and summarising the most relevant passages in three sentences or fewer.",
  },
  {
    q: "How does MediBot answer medical questions?",
    a: "MediBot uses retrieval-augmented generation (RAG). Your question is converted into an embedding, the three most similar passages are retrieved from a Pinecone vector index of the medical encyclopedia, and an OpenAI GPT model writes a concise answer based only on those passages.",
  },
  {
    q: "Where does MediBot's medical information come from?",
    a: "Answers are grounded in the Gale Encyclopedia of Medicine (Second Edition, Volume 1, topics A–B), a reference work covering diseases, disorders, tests, treatments and drugs. If the encyclopedia does not contain the answer, MediBot says it does not know.",
  },
  {
    q: "Is MediBot a replacement for a doctor?",
    a: "No. MediBot provides general educational information only. It cannot diagnose, treat or give personal medical advice. Always consult a qualified healthcare professional, and call your local emergency number in an emergency.",
  },
  {
    q: "Is MediBot free to use?",
    a: "Yes. MediBot is free to use in any modern web browser with no sign-up required. To keep it free for everyone, each visitor can send up to 5 messages per 24 hours.",
  },
  {
    q: "Does MediBot store my questions?",
    a: "MediBot does not require an account and does not keep a chat history. Questions are sent to the server only to generate an answer.",
  },
];

export const disclaimer =
  "MediBot provides general educational information, not medical advice. It does not diagnose or treat conditions. Always consult a qualified healthcare professional. In an emergency, call your local emergency number.";

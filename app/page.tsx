import Chat from "@/components/Chat";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { disclaimer, faqs, site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <JsonLd />
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="/" className="brand" aria-label={`${site.name} home`}>
            <span className="brand-mark" aria-hidden="true">✚</span>
            {site.name}
          </a>
          <nav aria-label="Main">
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </header>

      <main className="wrap">
        <section className="hero" aria-labelledby="page-title">
          <h1 id="page-title">AI Medical Chatbot for Your Health Questions</h1>
          {/* Answer-first summary: the passage answer engines quote. */}
          <p className="lede speakable">
            {site.name} is a free AI medical chatbot that answers questions about diseases, symptoms,
            treatments and medications. It searches the <em>Gale Encyclopedia of Medicine</em> and replies
            in three sentences or fewer, in plain English.
          </p>
        </section>

        <Chat />

        <p className="disclaimer" role="note"><strong>Medical disclaimer:</strong> {disclaimer}</p>

        <section id="how-it-works" className="section" aria-labelledby="how-title">
          <h2 id="how-title">How {site.name} works</h2>
          <ol className="steps">
            <li>
              <h3>1. You ask a question</h3>
              <p>Type a health question in everyday language, such as “What causes asthma?”.</p>
            </li>
            <li>
              <h3>2. It finds trusted passages</h3>
              <p>
                Your question is turned into a semantic embedding and matched against thousands of passages from the
                medical encyclopedia stored in a vector database.
              </p>
            </li>
            <li>
              <h3>3. AI writes a short answer</h3>
              <p>
                A GPT model answers using only the three most relevant passages. If they don’t contain the answer,{" "}
                {site.name} says it doesn’t know instead of guessing.
              </p>
            </li>
          </ol>
        </section>

        <section id="faq" className="section" aria-labelledby="faq-title">
          <h2 id="faq-title">Frequently asked questions</h2>
          <div className="faq">
            {faqs.map(({ q, a }) => (
              <details key={q}>
                <summary><h3>{q}</h3></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="updated">
          Last updated: <time dateTime={site.updatedAt}>{new Date(site.updatedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</time>
        </p>
      </main>

      <Footer />
    </>
  );
}

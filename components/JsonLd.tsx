import { disclaimer, faqs, site } from "@/lib/site";

/** Structured data for search engines and answer engines (one @graph, cross-linked by @id). */
export default function JsonLd() {
  const url = `${site.url}/`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.builder.url}#organization`,
        name: site.builder.name,
        url: site.builder.url,
      },
      {
        "@type": "Person",
        "@id": `${site.concept.url}#person`,
        name: site.concept.name,
        url: site.concept.url,
      },
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: site.name,
        description: site.description,
        inLanguage: "en",
        publisher: { "@id": `${site.builder.url}#organization` },
      },
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: site.name,
        url,
        description: site.description,
        applicationCategory: "HealthApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        creator: { "@id": `${site.builder.url}#organization` },
        author: { "@id": `${site.concept.url}#person` },
      },
      {
        "@type": "MedicalWebPage",
        "@id": `${url}#webpage`,
        url,
        name: site.title,
        description: site.description,
        inLanguage: "en",
        isPartOf: { "@id": `${url}#website` },
        about: { "@type": "MedicalCondition", name: "General health and medical conditions" },
        audience: { "@type": "PeopleAudience", audienceType: "Patient" },
        mainEntity: { "@id": `${url}#app` },
        datePublished: site.publishedAt,
        dateModified: site.updatedAt,
        lastReviewed: site.updatedAt,
        abstract: disclaimer,
        speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".speakable"] },
        author: { "@id": `${site.concept.url}#person` },
        publisher: { "@id": `${site.builder.url}#organization` },
        citation: {
          "@type": "Book",
          name: "The Gale Encyclopedia of Medicine",
          bookEdition: "Second Edition",
          publisher: { "@type": "Organization", name: "Gale Group" },
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        isPartOf: { "@id": `${url}#webpage` },
        mainEntity: faqs.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // Escape "<" so content can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}

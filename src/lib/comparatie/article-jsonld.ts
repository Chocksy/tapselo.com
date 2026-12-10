import { canonicalUrl } from "../unelte/jsonld.ts";

const TAPSELO_ORG = {
  "@type": "Organization" as const,
  name: "Tapselo",
  url: "https://tapselo.com/",
  logo: { "@type": "ImageObject" as const, url: "https://tapselo.com/logo.png" },
};

/** Article JSON-LD for neutral competitor comparisons published by Tapselo (Organization author). */
export function comparatieArticleJsonLd(opts: {
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
}): Record<string, unknown> {
  const pageUrl = canonicalUrl(opts.path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.headline,
    description: opts.description,
    inLanguage: "ro-RO",
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    author: TAPSELO_ORG,
    publisher: TAPSELO_ORG,
  };
}

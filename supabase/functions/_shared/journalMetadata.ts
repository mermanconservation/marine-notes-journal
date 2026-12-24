/**
 * Journal-level metadata and the normalised public article record shared by the
 * OAI-PMH endpoint, the static metadata export and the article pages.
 * Only values present in the published record are ever emitted.
 */
export const JOURNAL = {
  title: "Marine Notes Journal",
  abbreviation: "Mar. Notes J.",
  issn: "2979-8841",
  baseUrl: "https://www.marinenotesjournal.com",
  publisher: "Merman Conservation Expeditions Ltd",
  publisherRor: "https://ror.org/03z531410",
  adminEmail: "editor@marinenotesjournal.com",
  language: "en",
  languageIso6393: "eng",
  licenseName: "Creative Commons Attribution 4.0 International",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  oaiRepositoryIdentifier: "marinenotesjournal.com",
} as const;

export interface RawArticle {
  doi: string;
  externalDoi?: string | null;
  title: string;
  authors: string;
  orcidIds?: (string | null)[] | null;
  affiliations?: (string | null)[] | null;
  type: string;
  publicationDate: string;
  metadataUpdated?: string | null;
  pdfUrl?: string | null;
  volume: string;
  issue: string;
  abstract: string;
  pages?: string | null;
  keywords?: string[] | string | null;
  language?: string | null;
  funding?: { funderName: string; awardNumber?: string; funderIdentifier?: string }[] | null;
  references?: { text?: string; doi?: string; url?: string }[] | null;
  supplementaryFiles?: { name?: string; url?: string }[] | null;
}

export interface PublicAuthor {
  name: string;
  orcid?: string;
  affiliation?: string;
}

export interface PublicArticle {
  articleId: string;
  oaiIdentifier: string;
  /** A registered DOI only; the journal's internal article ID is never presented as one. */
  doi?: string;
  title: string;
  authors: PublicAuthor[];
  abstract: string;
  keywords: string[];
  articleType: string;
  language: string;
  publicationDate: string;
  datestamp: string;
  volume: string;
  issue: string;
  firstPage?: string;
  lastPage?: string;
  landingPageUrl: string;
  metadataPageUrl: string;
  pdfUrl?: string;
  funding: { funderName: string; awardNumber?: string; funderIdentifier?: string }[];
  references: { text?: string; doi?: string; url?: string }[];
  /** Published supplementary files, with absolute public addresses. */
  supplementaryFiles: { name: string; url: string }[];
}

const ORCID = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const REAL_DOI = /^10\.\d{4,9}\/\S+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${JOURNAL.baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function oaiIdentifier(articleId: string): string {
  return `oai:${JOURNAL.oaiRepositoryIdentifier}:${articleId}`;
}

/** Returns the DOI only when it has the registered-DOI form (10.prefix/suffix). */
export function authenticDoi(value?: string | null): string | undefined {
  const doi = (value ?? "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return REAL_DOI.test(doi) ? doi : undefined;
}

function day(value?: string | null): string | undefined {
  const text = (value ?? "").slice(0, 10);
  return DAY.test(text) && !Number.isNaN(Date.parse(text)) ? text : undefined;
}

// "Dr"/"Prof" need a full stop or a space after them, so names such as "Drew" stay whole.
const LEADING_HONORIFIC = /^(?:(?:dr|prof)(?:\.(?!-)\s*|\s+)|(?:doctor|professor)\s+)/i;

/**
 * Removes leading academic titles from an author name for machine-readable metadata.
 * The published byline is never changed; only the public record uses this form.
 */
export function normalizeAuthorName(name: string): string {
  let result = name.trim();
  while (LEADING_HONORIFIC.test(result)) {
    const rest = result.replace(LEADING_HONORIFIC, "");
    if (!rest) break;
    result = rest;
  }
  return result;
}

export function toPublicArticle(raw: RawArticle): PublicArticle | null {
  const publicationDate = day(raw.publicationDate);
  if (!raw.doi || !raw.title || !raw.authors || !publicationDate) return null;

  const names = raw.authors.split(",").map((n) => n.trim()).filter(Boolean);
  const authors = names.map((name, index) => {
    const orcid = (raw.orcidIds?.[index] ?? "").trim();
    const affiliation = (raw.affiliations?.[index] ?? "").trim();
    return {
      name: normalizeAuthorName(name),
      ...(ORCID.test(orcid) ? { orcid } : {}),
      ...(affiliation ? { affiliation } : {}),
    };
  });

  const keywords = (Array.isArray(raw.keywords) ? raw.keywords : (raw.keywords ?? "").split(/[;,]/))
    .map((k) => k.trim())
    .filter(Boolean);
  const [firstPage, lastPage] = (raw.pages ?? "").split("-").map((p) => p.trim());
  const updated = day(raw.metadataUpdated);

  return {
    articleId: raw.doi,
    oaiIdentifier: oaiIdentifier(raw.doi),
    doi: authenticDoi(raw.externalDoi),
    title: raw.title.trim(),
    authors,
    abstract: (raw.abstract ?? "").trim(),
    keywords,
    articleType: raw.type,
    language: (raw.language ?? JOURNAL.language).trim() || JOURNAL.language,
    publicationDate,
    datestamp: updated && updated > publicationDate ? updated : publicationDate,
    volume: String(raw.volume),
    issue: String(raw.issue),
    ...(firstPage ? { firstPage } : {}),
    ...(lastPage ? { lastPage } : {}),
    landingPageUrl: `${JOURNAL.baseUrl}/doi/${raw.doi}`,
    metadataPageUrl: `${JOURNAL.baseUrl}/articles/${raw.doi}.html`,
    ...(raw.pdfUrl ? { pdfUrl: absoluteUrl(raw.pdfUrl) } : {}),
    funding: (raw.funding ?? []).filter((f) => f?.funderName?.trim()),
    references: (raw.references ?? []).filter((r) => r && (r.text || r.doi || r.url)),
    supplementaryFiles: (raw.supplementaryFiles ?? [])
      .filter((f) => f?.url?.trim())
      .map((f) => ({ name: (f.name ?? "").trim() || "Supplementary file", url: absoluteUrl(f.url!.trim()) })),
  };
}

/** Published records only, one per article ID, in a stable order for harvesting. */
export function toPublicArticles(raw: RawArticle[]): PublicArticle[] {
  const seen = new Set<string>();
  const out: PublicArticle[] = [];
  for (const item of raw) {
    const article = toPublicArticle(item);
    if (!article || seen.has(article.articleId)) continue;
    seen.add(article.articleId);
    out.push(article);
  }
  return out.sort((a, b) => a.datestamp.localeCompare(b.datestamp) || a.articleId.localeCompare(b.articleId));
}

/** Schema.org ScholarlyArticle built from the published record. */
export function scholarlyArticleJsonLd(article: PublicArticle) {
  const pagination = article.firstPage
    ? article.lastPage ? `${article.firstPage}-${article.lastPage}` : article.firstPage
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    "@id": article.landingPageUrl,
    url: article.landingPageUrl,
    mainEntityOfPage: article.landingPageUrl,
    headline: article.title,
    name: article.title,
    ...(article.abstract ? { abstract: article.abstract, description: article.abstract.slice(0, 300) } : {}),
    ...(article.keywords.length ? { keywords: article.keywords.join(", ") } : {}),
    articleSection: article.articleType,
    inLanguage: article.language,
    datePublished: article.publicationDate,
    ...(article.datestamp !== article.publicationDate ? { dateModified: article.datestamp } : {}),
    isAccessibleForFree: true,
    license: JOURNAL.licenseUrl,
    ...(pagination ? { pagination } : {}),
    ...(article.firstPage ? { pageStart: article.firstPage } : {}),
    ...(article.lastPage ? { pageEnd: article.lastPage } : {}),
    identifier: [
      { "@type": "PropertyValue", propertyID: "Article ID", value: article.articleId },
      ...(article.doi ? [{ "@type": "PropertyValue", propertyID: "DOI", value: article.doi }] : []),
    ],
    ...(article.doi ? { sameAs: `https://doi.org/${article.doi}` } : {}),
    author: article.authors.map((a) => ({
      "@type": "Person",
      name: a.name,
      ...(a.orcid ? { identifier: `https://orcid.org/${a.orcid}`, sameAs: `https://orcid.org/${a.orcid}` } : {}),
      ...(a.affiliation ? { affiliation: { "@type": "Organization", name: a.affiliation } } : {}),
    })),
    publisher: {
      "@type": "Organization",
      name: JOURNAL.publisher,
      identifier: JOURNAL.publisherRor,
      sameAs: JOURNAL.publisherRor,
    },
    isPartOf: {
      "@type": "PublicationIssue",
      issueNumber: article.issue,
      isPartOf: {
        "@type": "PublicationVolume",
        volumeNumber: article.volume,
        isPartOf: { "@type": "Periodical", name: JOURNAL.title, issn: JOURNAL.issn, url: JOURNAL.baseUrl },
      },
    },
    ...(article.pdfUrl
      ? { encoding: { "@type": "MediaObject", encodingFormat: "application/pdf", contentUrl: article.pdfUrl } }
      : {}),
    ...(article.funding.length
      ? { funder: article.funding.map((f) => ({ "@type": "Organization", name: f.funderName })) }
      : {}),
    ...(article.references.length
      ? { citation: article.references.map((r) => r.doi ? `https://doi.org/${r.doi}` : r.url ?? r.text) }
      : {}),
  };
}

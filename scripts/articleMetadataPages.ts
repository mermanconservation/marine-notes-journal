/**
 * Builds the files crawlers can read without running the site's scripts:
 * one static HTML metadata page per published article and the public JSON export.
 */
import { JOURNAL, type PublicArticle, scholarlyArticleJsonLd } from "../supabase/functions/_shared/journalMetadata";

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const meta = (name: string, content: string | undefined, attr = "name") =>
  content ? `    <meta ${attr}="${name}" content="${esc(content)}" />` : "";

/** Google Scholar, Dublin Core and social tags for one article. */
export function articleMetaTags(a: PublicArticle): string[] {
  return [
    meta("description", a.abstract.slice(0, 300)),
    meta("citation_title", a.title),
    ...a.authors.flatMap((author) => [
      meta("citation_author", author.name),
      author.affiliation ? meta("citation_author_institution", author.affiliation) : "",
      author.orcid ? meta("citation_author_orcid", author.orcid) : "",
    ]),
    meta("citation_publication_date", a.publicationDate.replace(/-/g, "/")),
    meta("citation_journal_title", JOURNAL.title),
    meta("citation_journal_abbrev", JOURNAL.abbreviation),
    meta("citation_issn", JOURNAL.issn),
    meta("citation_volume", a.volume),
    meta("citation_issue", a.issue),
    meta("citation_firstpage", a.firstPage),
    meta("citation_lastpage", a.lastPage),
    meta("citation_doi", a.doi),
    meta("citation_abstract_html_url", a.landingPageUrl),
    meta("citation_pdf_url", a.pdfUrl),
    meta("citation_publisher", JOURNAL.publisher),
    meta("citation_language", a.language),
    meta("citation_keywords", a.keywords.join("; ") || undefined),
    ...a.references.map((r) => meta("citation_reference", r.text ?? r.doi ?? r.url)),
    meta("DC.title", a.title),
    ...a.authors.map((author) => meta("DC.creator", author.name)),
    meta("DC.date", a.publicationDate),
    meta("DC.publisher", JOURNAL.publisher),
    meta("DC.source", `${JOURNAL.title}, ISSN ${JOURNAL.issn}`),
    meta("DC.type", "Text"),
    meta("DC.language", a.language),
    meta("DC.rights", JOURNAL.licenseUrl),
    meta("DC.identifier", a.doi ? `https://doi.org/${a.doi}` : a.landingPageUrl),
    meta("DC.identifier", a.pdfUrl),
    a.pdfUrl ? meta("DC.format", "application/pdf") : "",
    meta("og:type", "article", "property"),
    meta("og:title", `${a.title} | ${JOURNAL.title}`, "property"),
    meta("og:description", a.abstract.slice(0, 300), "property"),
    meta("og:url", a.landingPageUrl, "property"),
  ].filter(Boolean);
}

export function articleMetadataPage(a: PublicArticle): string {
  const pages = a.firstPage ? `, pp. ${a.firstPage}${a.lastPage ? `–${a.lastPage}` : ""}` : "";
  const [y, m, d] = a.publicationDate.split("-");
  const authors = a.authors
    .map((author) =>
      author.orcid
        ? `${esc(author.name)} (<a href="https://orcid.org/${author.orcid}">ORCID ${author.orcid}</a>)`
        : esc(author.name)
    )
    .join(", ");
  const affiliations = a.authors.filter((author) => author.affiliation)
    .map((author) => `<li>${esc(author.name)}: ${esc(author.affiliation!)}</li>`).join("\n");
  return `<!DOCTYPE html>
<html lang="${esc(a.language)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(a.title)} | ${JOURNAL.title}</title>
    <link rel="canonical" href="${a.landingPageUrl}" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="license" href="${JOURNAL.licenseUrl}" />
${articleMetaTags(a).join("\n")}
    <script type="application/ld+json">${JSON.stringify(scholarlyArticleJsonLd(a)).replace(/</g, "\\u003c")}</script>
    <style>
      body { font-family: Georgia, "Times New Roman", serif; line-height: 1.6; color: #1a2332; max-width: 46rem; margin: 0 auto; padding: 2rem 1.25rem; }
      h1 { font-size: 1.6rem; line-height: 1.3; }
      .journal, dl, .links { font-family: system-ui, sans-serif; font-size: 0.95rem; }
      .journal { color: #0b3d5c; font-weight: 600; }
      dt { font-weight: 600; float: left; clear: left; width: 9rem; }
      dd { margin: 0 0 0.35rem 9rem; }
      a { color: #0b3d5c; }
      @media (max-width: 30rem) { dt { float: none; width: auto; } dd { margin-left: 0; } }
    </style>
  </head>
  <body>
    <main>
      <p class="journal">${JOURNAL.title} · ISSN ${JOURNAL.issn} (Online)</p>
      <h1>${esc(a.title)}</h1>
      <p>${authors}</p>
${affiliations ? `      <ul aria-label="Author affiliations">${affiliations}</ul>` : ""}
      <dl>
        <dt>Article type</dt><dd>${esc(a.articleType)}</dd>
        <dt>Published</dt><dd>${d}/${m}/${y}</dd>
        <dt>Volume and issue</dt><dd>Volume ${esc(a.volume)}, Issue ${esc(a.issue)}${pages}</dd>
        <dt>Article ID</dt><dd>${esc(a.articleId)}</dd>
${a.doi ? `        <dt>DOI</dt><dd><a href="https://doi.org/${esc(a.doi)}">${esc(a.doi)}</a></dd>\n` : ""}${
    a.keywords.length ? `        <dt>Keywords</dt><dd>${esc(a.keywords.join("; "))}</dd>\n` : ""
  }        <dt>Publisher</dt><dd><a href="${JOURNAL.publisherRor}">${JOURNAL.publisher}</a></dd>
        <dt>Licence</dt><dd><a href="${JOURNAL.licenseUrl}">${JOURNAL.licenseName}</a> (open access)</dd>
      </dl>
      <h2>Abstract</h2>
      <p>${esc(a.abstract)}</p>
      <p class="links">
        <a href="${a.landingPageUrl}">Article page</a>${a.pdfUrl ? ` · <a href="${a.pdfUrl}">Full text (PDF)</a>` : ""}
      </p>
    </main>
  </body>
</html>
`;
}

export function metadataExport(articles: PublicArticle[], oaiBaseUrl: string) {
  return {
    journal: {
      title: JOURNAL.title,
      issn: JOURNAL.issn,
      url: JOURNAL.baseUrl,
      publisher: JOURNAL.publisher,
      publisherRor: JOURNAL.publisherRor,
      license: JOURNAL.licenseUrl,
      openAccess: true,
      oaiPmhBaseUrl: oaiBaseUrl,
      oaiPmhMetadataFormats: ["oai_dc", "oai_openaire"],
    },
    articleCount: articles.length,
    articles: articles.map((a) => ({
      ...a,
      license: JOURNAL.licenseUrl,
      openAccess: true,
      journal: JOURNAL.title,
      issn: JOURNAL.issn,
      publisher: JOURNAL.publisher,
    })),
  };
}

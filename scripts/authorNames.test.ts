import { expect, test } from "bun:test";
import catalog from "../src/data/articles.json";
import {
  normalizeAuthorName,
  type RawArticle,
  scholarlyArticleJsonLd,
  toPublicArticle,
  toPublicArticles,
} from "../supabase/functions/_shared/journalMetadata";
import { articleMetadataPage, articleMetaTags, metadataExport } from "./articleMetadataPages";

const HONORIFIC = /^(dr|prof|doctor|professor)\b/i;
const publicArticles = toPublicArticles(catalog.articles as RawArticle[]);

test("leading academic titles are removed, including stacked titles in any case", () => {
  for (const name of [
    "Dr. Jane Roe", "Dr Jane Roe", "dr. Jane Roe", "DR Jane Roe", "Dr.Jane Roe",
    "Prof. Jane Roe", "Prof Jane Roe", "Doctor Jane Roe", "PROFESSOR Jane Roe",
    "Prof. Dr. Jane Roe", "Professor Doctor Jane Roe", "Prof.Dr. Jane Roe", "  Dr.  Jane Roe ",
  ]) {
    expect(normalizeAuthorName(name)).toBe("Jane Roe");
  }
});

test("initials, accents, compound surnames and look-alike names are left alone", () => {
  for (const name of [
    "J. R. R. Smith", "D.R. Smith", "Drew Barrymore", "Profeta Rossi", "Doctorow Cory",
    "Diego Lozano-Cortés", "Riaan van der Merwe", "María de la Cruz", "Farida Doctor", "Jane Roe, PhD",
  ]) {
    expect(normalizeAuthorName(name)).toBe(name);
  }
  expect(normalizeAuthorName("Dr. J. Díaz-Muñoz")).toBe("J. Díaz-Muñoz");
  expect(normalizeAuthorName("Professor")).toBe("Professor");
});

test("author order, ORCID iDs and affiliations stay with the same person", () => {
  const article = toPublicArticle({
    doi: "MNJ-2027-001",
    title: "A future article",
    authors: "Prof. Zoë van der Berg, John Doe, Dr Ana Lozano-Cortés",
    orcidIds: ["0000-0001-9181-0292", "", "0000-0002-7046-7955"],
    affiliations: ["First Institute", "Second Institute", "Third Institute"],
    type: "Research Article",
    publicationDate: "2027-01-10",
    volume: "2",
    issue: "1",
    abstract: "Text.",
  })!;
  expect(article.authors).toEqual([
    { name: "Zoë van der Berg", orcid: "0000-0001-9181-0292", affiliation: "First Institute" },
    { name: "John Doe", affiliation: "Second Institute" },
    { name: "Ana Lozano-Cortés", orcid: "0000-0002-7046-7955", affiliation: "Third Institute" },
  ]);
});

test("no public page, tag, JSON-LD or export carries an academic title", () => {
  for (const article of publicArticles) {
    for (const tag of articleMetaTags(article)) {
      const author = /name="(?:citation_author|DC\.creator)" content="([^"]*)"/.exec(tag)?.[1];
      if (author) expect(author).not.toMatch(HONORIFIC);
    }
    for (const author of scholarlyArticleJsonLd(article).author) expect(author.name).not.toMatch(HONORIFIC);
    expect(articleMetadataPage(article)).not.toContain("Dr. Maria");
  }
  const exported = JSON.stringify(metadataExport(publicArticles, "https://example.org/oai"));
  expect(exported).toContain('"name":"Maria Fernanda Silva"');
  expect(exported).not.toContain("Dr. Maria");
});

test("only the corrected record gets a new datestamp; bylines, IDs and publication dates are unchanged", () => {
  expect(publicArticles.map((a) => a.articleId).sort()).toEqual(
    [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `MNJ-2026-00${n}`),
  );
  const corrected = publicArticles.find((a) => a.articleId === "MNJ-2026-001")!;
  expect(corrected.publicationDate).toBe("2026-01-01");
  expect(corrected.datestamp > "2026-12-22").toBe(true);
  for (const other of publicArticles.filter((a) => a !== corrected)) expect(other.datestamp).toBe("2026-12-22");
  expect(catalog.articles.find((a) => a.doi === "MNJ-2026-001")!.authors).toBe("Dr. Maria Fernanda Silva");
});

import { expect, test } from "bun:test";
import catalog from "../src/data/articles.json";
import { toPublicArticles } from "../supabase/functions/_shared/journalMetadata";
import { articleMetadataPage, articleMetaTags } from "./articleMetadataPages";

test("published pages expose each author's printed affiliation directly after their citation_author tag", () => {
  for (const article of toPublicArticles(catalog.articles)) {
    const tags = articleMetaTags(article);
    expect(article.authors.every((author) => Boolean(author.affiliation))).toBe(true);
    for (const author of article.authors) {
      const index = tags.findIndex((tag) => tag.includes('name="citation_author"') && tag.includes(author.name));
      expect(index).toBeGreaterThan(-1);
      expect(tags[index + 1]).toContain('name="citation_author_institution"');
    }
    const html = articleMetadataPage(article);
    expect(html).toContain('name="citation_title"');
    expect(html).toContain(`name="citation_pdf_url" content="${article.pdfUrl}"`);
    expect(html).toContain('aria-label="Author affiliations"');
  }
});

test("affiliations follow each manuscript rather than being inferred from an author's other publications", () => {
  const articles = toPublicArticles(catalog.articles);
  expect(articles.find((a) => a.articleId === "MNJ-2026-005")!.authors[0].affiliation).toBe("Southampton, UK");
  expect(articles.find((a) => a.articleId === "MNJ-2026-008")!.authors[1].affiliation).toBe("University of Southampton, United Kingdom");
  const coral = articles.find((a) => a.articleId === "MNJ-2026-007")!;
  expect(coral.authors.find((a) => a.name === "Karuppasamy Manikandan")!.affiliation).toContain("King Fahd University");
  expect(coral.authors.find((a) => a.name === "Ali Alshafie")!.affiliation).toContain("Saudi Aramco");
});
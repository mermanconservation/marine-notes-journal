import { expect, test } from "bun:test";
import { hIndex, publicationsByYear, summariseCitations, summariseUsage } from "../src/utils/scientificMetrics";
import { authenticDoi, toPublicArticle, scholarlyArticleJsonLd } from "../supabase/functions/_shared/journalMetadata";

test("yearly publication statistics count each article once in its publication year", () => {
  expect(
    publicationsByYear([
      { doi: "A", publicationDate: "2026-01-01" },
      { doi: "A", publicationDate: "2026-01-01" },
      { doi: "B", publicationDate: "2027-03-02" },
      { doi: "C", publicationDate: "2026-11-30" },
    ]),
  ).toEqual([{ year: 2026, count: 2 }, { year: 2027, count: 1 }]);
});

test("h-index is the largest h with h articles cited at least h times", () => {
  expect(hIndex([])).toBe(0);
  expect(hIndex([0, 0])).toBe(0);
  expect(hIndex([10, 8, 5, 4, 3])).toBe(4);
  expect(hIndex([25, 8, 5, 3, 3])).toBe(3);
});

test("usage is unavailable until an event is recorded, never shown as zero", () => {
  expect(summariseUsage([], ["A"])).toBeNull();
  expect(summariseUsage(undefined, ["A"])).toBeNull();
  expect(summariseUsage([{ article_id: "UNPUBLISHED", event_type: "abstract_view", total: 9 }], ["A"])).toBeNull();
});

test("usage totals add up per event type across published articles", () => {
  const usage = summariseUsage(
    [
      { article_id: "A", event_type: "abstract_view", total: 5, first_recorded: "2026-12-22T08:00:00Z" },
      { article_id: "B", event_type: "abstract_view", total: 2, first_recorded: "2026-12-23T08:00:00Z" },
      { article_id: "A", event_type: "pdf_download", total: 3, first_recorded: "2026-12-24T08:00:00Z" },
    ],
    ["A", "B"],
  )!;
  expect(usage.totals).toEqual({ abstract_view: 7, fulltext_view: 0, pdf_download: 3 });
  expect(usage.byArticle.get("A")!.pdf_download).toBe(3);
  expect(usage.since).toBe("2026-12-22T08:00:00Z");
});

test("manuscript views and downloads are isolated to that article, without counting PDF opens as page views", () => {
  const rows = [
    { article_id: "A", event_type: "abstract_view", total: 5 },
    { article_id: "A", event_type: "fulltext_view", total: 9 },
    { article_id: "A", event_type: "pdf_download", total: 3 },
    { article_id: "B", event_type: "abstract_view", total: 100 },
  ];
  const counts = summariseUsage(rows, ["A"])!;
  expect(counts.totals.abstract_view).toBe(5);
  expect(counts.totals.pdf_download).toBe(3);
  expect(summariseUsage(rows, ["C"])).toBeNull();
});

test("a recorded article with no download events has zero downloads", () => {
  const counts = summariseUsage([{ article_id: "A", event_type: "abstract_view", total: 1 }], ["A"])!;
  expect(counts.totals.pdf_download).toBe(0);
});

test("citations are reported per verified source and unavailable without data", () => {
  const rows = [
    { article_id: "A", source: "openalex", citation_count: 3, checked_at: "2026-12-01T00:00:00Z" },
    { article_id: "B", source: "openalex", citation_count: 1, checked_at: "2026-12-02T00:00:00Z" },
  ];
  expect(summariseCitations(rows, "opencitations", ["A", "B"])).toBeNull();
  const openalex = summariseCitations(rows, "openalex", ["A", "B"])!;
  expect(openalex.total).toBe(4);
  expect(openalex.hIndex).toBe(1);
  expect(openalex.checkedAt).toBe("2026-12-02T00:00:00Z");
});

test("an article's verified zero is shown as zero, while unreported sources stay unavailable", () => {
  const rows = [
    { article_id: "A", source: "openalex", citation_count: 0, checked_at: "2026-12-01T00:00:00Z" },
    { article_id: "B", source: "opencitations", citation_count: 8, checked_at: "2026-12-02T00:00:00Z" },
  ];
  expect(summariseCitations(rows, "openalex", ["A"])!.total).toBe(0);
  expect(summariseCitations(rows, "opencitations", ["A"])).toBeNull();
});

test("the journal's article ID is never treated as a DOI", () => {
  expect(authenticDoi("MNJ-2026-008")).toBeUndefined();
  expect(authenticDoi("")).toBeUndefined();
  expect(authenticDoi("https://doi.org/10.6084/m9.figshare.35164993.v1")).toBe("10.6084/m9.figshare.35164993.v1");
  const article = toPublicArticle({
    doi: "MNJ-2026-008", title: "T", authors: "Jane Roe, John Doe", orcidIds: ["", "0000-0001-9181-0292"],
    type: "Short Communication", publicationDate: "2026-11-30", volume: "2", issue: "1", abstract: "A", pages: "26-32",
  })!;
  expect(article.doi).toBeUndefined();
  expect(article.authors).toEqual([{ name: "Jane Roe" }, { name: "John Doe", orcid: "0000-0001-9181-0292" }]);
  const jsonLd = scholarlyArticleJsonLd(article);
  expect(jsonLd["@type"]).toBe("ScholarlyArticle");
  expect(JSON.stringify(jsonLd)).not.toContain("doi.org");
});

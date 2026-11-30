import { expect, test } from "bun:test";
import { nextArticleId } from "../supabase/functions/_shared/articleIds";
import articles from "../src/data/articles.json";
import edgeCatalog from "../supabase/functions/_shared/publicArticles.json";

test("static coral publication prevents reuse of MNJ-2026-007", () => {
  expect(nextArticleId(["MNJ-2026-006", "MNJ-2026-007"], 2026).doi).toBe("MNJ-2026-008");
});

test("number selection uses the maximum, not insertion order or year", () => {
  expect(nextArticleId(["MNJ-2026-012", "MNJ-2026-005", "10.6084/example"], 2027)).toEqual({ doi: "MNJ-2027-013", nextNum: 13 });
});

test("committed archive includes National Marine Week separately from coral", () => {
  expect(articles.articles.find(a => a.doi === "MNJ-2026-008")?.title).toContain("National Marine Week");
  expect(articles.articles.find(a => a.doi === "MNJ-2026-007")?.title).toContain("Coral");
  expect(new Set(articles.articles.map(a => a.doi)).size).toBe(articles.articles.length);
});

test("publishing catalog matches the canonical public archive", () => {
  expect(edgeCatalog).toEqual(articles);
  expect(nextArticleId(edgeCatalog.articles.map(a => a.doi), 2026).doi).toBe("MNJ-2026-009");
});
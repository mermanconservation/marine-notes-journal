import { expect, test } from "bun:test";
import { indexInputSchema, metricText, openAlexIndex } from "../src/lib/journalIndexes";
test("unreported metrics stay unavailable; a verified zero stays zero", () => {
  expect(metricText(openAlexIndex)).toBe("Not yet available");
  expect(metricText({ ...openAlexIndex, metric_value: 0 })).toBe("0");
});
test("metrics require a label, source and checked date", () => {
  expect(indexInputSchema.safeParse({ ...openAlexIndex, metric_value: 3 }).success).toBe(false);
  expect(indexInputSchema.safeParse({ ...openAlexIndex, metric_value: 3, metric_label: "h-index", metric_source_url: openAlexIndex.profile_url, metric_checked_on: "2026-12-24" }).success).toBe(true);
  expect(indexInputSchema.safeParse({ ...openAlexIndex, metric_value: -1 }).success).toBe(false);
});
test("registration is not indexing and links must use HTTPS", () => {
  expect(indexInputSchema.parse({ ...openAlexIndex, status: "registered" }).status).toBe("registered");
  expect(indexInputSchema.safeParse({ ...openAlexIndex, profile_url: "javascript:alert(1)" }).success).toBe(false);
  expect(indexInputSchema.safeParse({ ...openAlexIndex, logo_url: "http://example.com/logo.png" }).success).toBe(false);
});

import { normaliseOpenAlex } from "../supabase/functions/index-metrics/metrics";
test("manually checked metrics preserve source zeros and do not invent missing figures", () => {
  const source = { id: openAlexIndex.profile_url, issn: ["2979-8841"], works_count: 0, cited_by_count: 0, summary_stats: { h_index: 0 } };
  expect(normaliseOpenAlex(source, "2026-12-24")?.works).toBe(0);
  expect(normaliseOpenAlex(source, "2026-12-24")?.hIndex).toBe(0);
  expect(normaliseOpenAlex(source, "2026-12-24")?.i10Index).toBe(null);
  expect(normaliseOpenAlex({ ...source, id: "https://openalex.org/S123" }, "2026-12-24")).toBe(null);
  expect(normaliseOpenAlex({ ...source, issn: ["1234-5678"] }, "2026-12-24")).toBe(null);
});

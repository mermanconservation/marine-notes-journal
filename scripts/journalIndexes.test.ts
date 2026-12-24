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

import { expect, test } from "bun:test";
import { getManuscriptWordLimit, MANUSCRIPT_TYPES } from "../src/lib/manuscriptTypes";

test("Briefing Paper is a 3–4 page submission choice without a word limit", () => {
  const briefing = MANUSCRIPT_TYPES.find((type) => type.value === "briefing-paper");
  expect(briefing).toMatchObject({ label: "Briefing Paper", wordLimit: null, pageLimit: "3–4 pages" });
  expect(getManuscriptWordLimit("briefing-paper")).toBeNull();
  expect(getManuscriptWordLimit("Briefing Paper")).toBeNull();
});

test("submission choices have unique values and labels", () => {
  expect(new Set(MANUSCRIPT_TYPES.map((type) => type.value)).size).toBe(MANUSCRIPT_TYPES.length);
  expect(new Set(MANUSCRIPT_TYPES.map((type) => type.label)).size).toBe(MANUSCRIPT_TYPES.length);
});

test("word-limit lookup preserves existing submission keys and rejects unknown types", () => {
  expect(getManuscriptWordLimit("review")).toBe(10000);
  expect(getManuscriptWordLimit("technical-report")).toBe(5000);
  expect(getManuscriptWordLimit("invented-category")).toBeNull();
});

import { expect, test } from "bun:test";
import { getManuscriptWordLimit, MANUSCRIPT_TYPES } from "../src/lib/manuscriptTypes";

test("Briefing Paper is a submission choice with a 10,000-word main-review limit", () => {
  const briefing = MANUSCRIPT_TYPES.find((type) => type.value === "briefing-paper");
  expect(briefing).toMatchObject({ label: "Briefing Paper", wordLimit: 10000 });
  expect(getManuscriptWordLimit("briefing-paper")).toBe(10000);
  expect(getManuscriptWordLimit("Briefing Paper")).toBe(10000);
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

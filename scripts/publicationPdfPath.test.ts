import { expect, test } from "bun:test";
import { publicationPdfPath } from "../src/utils/publicationPdfPath";

test("chosen Volume 2 sends the PDF to 2027 regardless of the article ID year", () => {
  expect(publicationPdfPath("2", "1", "MNJ-2026-008", "Marine week")).toBe("2027/vol2-iss1-MNJ-2026-008-Marine-week.pdf");
});

test("chosen Volume 3 and Issue 2 send the PDF to 2028", () => {
  expect(publicationPdfPath("3", "2", "MNJ-2026-008", "Marine week")).toBe("2028/vol3-iss2-MNJ-2026-008-Marine-week.pdf");
});
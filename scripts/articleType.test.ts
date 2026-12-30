import { expect, test } from "bun:test";
import { normalizeArticleType } from "../supabase/functions/_shared/articleType";

test("Short Communication submission keys are accepted for publishing", () => {
  expect(normalizeArticleType("short_communication")).toBe("Short Communication");
  expect(normalizeArticleType("short-communication")).toBe("Short Communication");
});

test("all ten submission categories map to publication labels", () => {
  const expected = {
    research_article: "Research Article", review_article: "Review Article", briefing_paper: "Briefing Paper",
    short_communication: "Short Communication", technical_report: "Technical Report / Risk Assessment",
    conservation_news: "Conservation News", field_notes: "Field Notes",
    observational_reports: "Observational Reports", case_study: "Case Study",
    methodology: "Methodology Paper",
  };
  for (const [key, label] of Object.entries(expected)) {
    expect(normalizeArticleType(key)).toBe(label);
    expect(normalizeArticleType(key.replace(/_/g, "-"))).toBe(label);
    expect(normalizeArticleType(label)).toBe(label);
  }
  expect(normalizeArticleType("review")).toBe("Review Article");
  expect(normalizeArticleType("briefing-paper")).toBe("Briefing Paper");
  expect(normalizeArticleType("briefing_papers")).toBe("Briefing Paper");
  expect(normalizeArticleType("Briefing Papers")).toBe("Briefing Paper");
});

test("unknown or non-text article categories remain rejected", () => {
  expect(normalizeArticleType("invented category")).toBeNull();
  expect(normalizeArticleType(null)).toBeNull();
  expect(normalizeArticleType(123)).toBeNull();
});
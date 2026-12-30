const TYPES: Record<string, string> = {
  research_article: "Research Article",
  review_article: "Review Article",
  briefing_paper: "Briefing Paper",
  short_communication: "Short Communication",
  technical_report: "Technical Report / Risk Assessment",
  conservation_news: "Conservation News",
  field_notes: "Field Notes",
  observational_reports: "Observational Reports",
  case_study: "Case Study",
  methodology: "Methodology Paper",
};

/** Accept submission keys and existing publication labels, never unknown AI labels. */
export function normalizeArticleType(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  const submissionKey = key.replace(/-/g, "_");
  if (TYPES[submissionKey]) return TYPES[submissionKey];
  if (key === "review") return "Review Article";
  if (key === "briefing" || key === "briefing papers" || submissionKey === "briefing_papers") return "Briefing Paper";
  return Object.values(TYPES).find(type => type.toLowerCase() === key)
    || (key === "methodology paper" ? "Methodology Paper" : null);
}
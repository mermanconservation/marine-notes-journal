export interface ManuscriptTypeOption {
  value: string;
  label: string;
  wordLimit: number | null;
  pageLimit?: string;
}

/** Canonical submission choices shared by author, editor and publishing screens. */
export const MANUSCRIPT_TYPES: ManuscriptTypeOption[] = [
  { value: "research-article", label: "Research Article", wordLimit: 8000 },
  { value: "review", label: "Review Article", wordLimit: 10000 },
  { value: "briefing-paper", label: "Briefing Paper", wordLimit: null, pageLimit: "3–4 pages" },
  { value: "short-communication", label: "Short Communication", wordLimit: 3000 },
  { value: "technical-report", label: "Technical Report / Risk Assessment", wordLimit: 5000 },
  { value: "field-notes", label: "Field Notes", wordLimit: 1500 },
  { value: "observational-reports", label: "Observational Reports", wordLimit: 3000 },
  { value: "conservation-news", label: "Conservation News", wordLimit: 2000 },
  { value: "case-study", label: "Case Study", wordLimit: 5000 },
  { value: "methodology", label: "Methodology Paper", wordLimit: 6000 },
];

/** Resolve the word limit for both submission keys and publication labels. */
export function getManuscriptWordLimit(value: string): number | null {
  const type = value.trim().toLowerCase().replace(/_/g, "-");
  if (!type) return null;

  const exact = MANUSCRIPT_TYPES.find((option) =>
    option.value === type || option.label.toLowerCase() === type
  );
  if (exact) return exact.wordLimit;

  if (type.includes("briefing")) return null;
  if (type.includes("research")) return 8000;
  if (type.includes("review")) return 10000;
  if (type.includes("short") || type.includes("communication")) return 3000;
  if (type.includes("technical") || type.includes("risk")) return 5000;
  if (type.includes("conservation")) return 2000;
  if (type.includes("field")) return 1500;
  if (type.includes("observational")) return 3000;
  if (type.includes("case")) return 5000;
  if (type.includes("methodology") || type.includes("method")) return 6000;
  return null;
}

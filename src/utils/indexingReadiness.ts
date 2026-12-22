// Pure helpers behind the admin indexing readiness dashboard.
// They only measure what the committed public archive shows; they never create evidence.

export interface ReadinessArticle {
  authors: string;
  type: string;
  volume: string | number;
  issue: string | number;
  publicationDate?: string;
}

export interface IssueEndogeny {
  volume: string;
  issue: string;
  total: number;
  editorAuthored: number;
  percent: number;
  exceedsLimit: boolean;
}

/** DOAJ: papers with an editor, board member or reviewer as author must not exceed 25% of an issue. */
export const DOAJ_ENDOGENY_LIMIT_PERCENT = 25;

const normaliseName = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(dr|prof|professor|mr|mrs|ms)\.?\s+/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const authorList = (authors: string) =>
  authors
    .split(/,|;|\band\b|&/i)
    .map(normaliseName)
    .filter(Boolean);

/** Share of each issue's articles that have at least one editorial team member as an author. */
export function endogenyByIssue(articles: ReadinessArticle[], teamNames: string[]): IssueEndogeny[] {
  const team = new Set(teamNames.map(normaliseName));
  const issues = new Map<string, IssueEndogeny>();
  for (const article of articles) {
    const volume = String(article.volume);
    const issue = String(article.issue);
    const key = `${volume}/${issue}`;
    const entry = issues.get(key) ?? { volume, issue, total: 0, editorAuthored: 0, percent: 0, exceedsLimit: false };
    entry.total += 1;
    if (authorList(article.authors).some((author) => team.has(author))) entry.editorAuthored += 1;
    issues.set(key, entry);
  }
  return [...issues.values()]
    .map((entry) => {
      const percent = Math.round((entry.editorAuthored / entry.total) * 100);
      return { ...entry, percent, exceedsLimit: percent > DOAJ_ENDOGENY_LIMIT_PERCENT };
    })
    .sort((a, b) => Number(a.volume) - Number(b.volume) || Number(a.issue) - Number(b.issue));
}

/** Days between the earliest publication date in the archive and the given day. */
export function publishingHistoryDays(articles: ReadinessArticle[], today: Date): number {
  const dates = articles
    .map((a) => (a.publicationDate ? new Date(a.publicationDate).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  if (dates.length === 0) return 0;
  return Math.max(0, Math.floor((today.getTime() - Math.min(...dates)) / 86_400_000));
}

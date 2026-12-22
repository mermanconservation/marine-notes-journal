/** Calculations for the Scientific metrics page. Missing data stays missing; nothing is estimated. */
export type UsageEvent = "abstract_view" | "fulltext_view" | "pdf_download";

export interface UsageRow {
  article_id: string;
  event_type: string;
  total: number;
  first_recorded?: string | null;
}

export interface CitationRow {
  article_id: string;
  source: string;
  citation_count: number;
  checked_at: string;
}

/** Published articles per publication year, earliest year first. */
export function publicationsByYear(articles: { doi: string; publicationDate: string }[]) {
  const seen = new Set<string>();
  const years = new Map<number, number>();
  for (const article of articles) {
    const year = Number(article.publicationDate?.slice(0, 4));
    if (seen.has(article.doi) || !Number.isInteger(year) || year < 1000) continue;
    seen.add(article.doi);
    years.set(year, (years.get(year) ?? 0) + 1);
  }
  return [...years].map(([year, count]) => ({ year, count })).sort((a, b) => a.year - b.year);
}

/** Largest h such that h articles each have at least h citations. */
export function hIndex(counts: number[]): number {
  const sorted = [...counts].sort((a, b) => b - a);
  let h = 0;
  while (h < sorted.length && sorted[h] >= h + 1) h++;
  return h;
}

/**
 * Usage totals for published articles. Returns null when no event has been
 * recorded yet, so the page can say "Not yet available" rather than show zero.
 */
export function summariseUsage(rows: UsageRow[] | undefined, articleIds: string[]) {
  const known = new Set(articleIds);
  const relevant = (rows ?? []).filter((r) => known.has(r.article_id) && Number(r.total) > 0);
  if (relevant.length === 0) return null;

  const totals: Record<UsageEvent, number> = { abstract_view: 0, fulltext_view: 0, pdf_download: 0 };
  const byArticle = new Map<string, Record<UsageEvent, number>>();
  let since: string | null = null;
  for (const row of relevant) {
    if (!(row.event_type in totals)) continue;
    const event = row.event_type as UsageEvent;
    totals[event] += Number(row.total);
    const entry = byArticle.get(row.article_id) ?? { abstract_view: 0, fulltext_view: 0, pdf_download: 0 };
    entry[event] += Number(row.total);
    byArticle.set(row.article_id, entry);
    if (row.first_recorded && (!since || row.first_recorded < since)) since = row.first_recorded;
  }
  return { totals, byArticle, since };
}

/** Citation figures for one external source, or null when that source has reported nothing. */
export function summariseCitations(rows: CitationRow[] | undefined, source: string, articleIds: string[]) {
  const known = new Set(articleIds);
  const relevant = (rows ?? []).filter((r) => r.source === source && known.has(r.article_id));
  if (relevant.length === 0) return null;
  const byArticle = new Map(relevant.map((r) => [r.article_id, r.citation_count]));
  return {
    total: relevant.reduce((sum, r) => sum + r.citation_count, 0),
    hIndex: hIndex(relevant.map((r) => r.citation_count)),
    articlesCovered: relevant.length,
    checkedAt: relevant.reduce((latest, r) => (r.checked_at > latest ? r.checked_at : latest), relevant[0].checked_at),
    byArticle,
  };
}

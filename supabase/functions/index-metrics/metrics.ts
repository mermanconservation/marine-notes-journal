export function normaliseOpenAlex(source: any, checkedAt: string) {
  if (source?.id !== "https://openalex.org/S7407165104" || !source?.issn?.includes("2979-8841")) return null;
  const figure = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
  return {
    profileUrl: source.id,
    sourceUrl: "https://api.openalex.org/sources/S7407165104",
    checkedAt,
    works: figure(source.works_count),
    citations: figure(source.cited_by_count),
    hIndex: figure(source.summary_stats?.h_index),
    i10Index: figure(source.summary_stats?.i10_index),
  };
}

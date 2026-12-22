import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/utils";
import { summariseCitations, type CitationRow } from "@/utils/scientificMetrics";

const NOT_AVAILABLE = "Not yet available";
const SOURCES = [
  { key: "openalex", name: "OpenAlex" },
  { key: "opencitations", name: "OpenCitations" },
];

/** Verified external citation counts for one published article. */
const ArticleCitations = ({ articleId }: { articleId: string }) => {
  const citationQuery = useQuery({
    queryKey: ["article-citation-counts", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("article_citation_counts")
        .select("article_id,source,citation_count,checked_at")
        .eq("article_id", articleId);
      if (error) throw error;
      return (data ?? []) as CitationRow[];
    },
    staleTime: 60_000,
  });

  return (
    <section aria-labelledby="article-citations-title" className="mb-6 rounded-lg border p-4">
      <div className="mb-3 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 id="article-citations-title" className="text-lg font-semibold">Citation data</h3>
      </div>

      {citationQuery.isLoading && <p className="text-sm text-muted-foreground">Loading citation counts…</p>}
      {citationQuery.isError && (
        <p role="alert" className="text-sm text-destructive">Citation counts could not be loaded at the moment.</p>
      )}
      {!citationQuery.isLoading && !citationQuery.isError && (
        <dl className="divide-y">
          {SOURCES.map((source) => {
            const summary = summariseCitations(citationQuery.data, source.key, [articleId]);
            return (
              <div key={source.key} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-sm font-medium">{source.name}</dt>
                <dd className="text-right">
                  <span className={summary ? "text-lg font-semibold text-primary" : "text-sm text-muted-foreground"}>
                    {summary ? summary.total.toLocaleString("en-GB") : NOT_AVAILABLE}
                  </span>
                  {summary && (
                    <span className="block text-xs text-muted-foreground">
                      Checked {formatDate(summary.checkedAt)}
                    </span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Counts come only from the named external source and are matched by the article's registered DOI. No estimate is
        shown when a source has not reported a count.
      </p>
      <Link to="/metrics" className="mt-3 inline-block text-sm text-primary hover:underline">
        View journal scientific metrics
      </Link>
    </section>
  );
};

export default ArticleCitations;

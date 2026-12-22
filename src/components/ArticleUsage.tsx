import { Download, Eye } from "lucide-react";
import { useArticleUsage } from "@/hooks/useArticleUsage";
import { summariseUsage } from "@/utils/scientificMetrics";

/** Counts for this manuscript only; missing history is never estimated. */
const ArticleUsage = ({ articleId, detailed = false }: { articleId: string; detailed?: boolean }) => {
  const query = useArticleUsage();
  const usage = summariseUsage(query.data, [articleId]);
  const number = (value: number | undefined) => value === undefined ? "Not yet available" : value.toLocaleString("en-GB");

  return (
    <div data-testid={`article-usage-${articleId}`} className={detailed ? "mb-6 rounded-lg border p-4" : "mt-3 text-xs text-muted-foreground"}>
      {detailed && <h3 className="mb-3 text-lg font-semibold">Views and downloads</h3>}
      {query.isLoading ? <p>Loading usage counts…</p> : query.isError ? (
        <p>Usage counts are currently unavailable.</p>
      ) : (
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          <div className="flex items-center gap-1.5" title="Recorded article-page views, not unique readers">
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            <dt>Views:</dt>
            <dd className="font-semibold">{number(usage?.totals.abstract_view)}</dd>
          </div>
          <div className="flex items-center gap-1.5" title="Recorded PDF download actions">
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <dt>Downloads:</dt>
            <dd className="font-semibold">{number(usage?.totals.pdf_download)}</dd>
          </div>
        </dl>
      )}
      {detailed && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Views count article-page visits; downloads count PDF download actions through this site.
        Earlier visits and PDFs opened directly elsewhere are not included. Automated agents and repeat actions
        within 30 seconds are excluded. These are usage counts, not unique readers.
      </p>}
    </div>
  );
};

export default ArticleUsage;
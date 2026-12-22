import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useArticles } from "@/hooks/useArticles";
import { formatDate } from "@/lib/utils";
import { METADATA_EXPORT_URL, OAI_BASE_URL, SITEMAP_URL } from "@/lib/openMetadata";
import {
  publicationsByYear,
  summariseCitations,
  summariseUsage,
  type CitationRow,
  type UsageRow,
} from "@/utils/scientificMetrics";

const NOT_AVAILABLE = "Not yet available";
const CITATION_SOURCES = [
  { key: "openalex", name: "OpenAlex" },
  { key: "opencitations", name: "OpenCitations" },
];

const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={value === NOT_AVAILABLE ? "mt-1 text-base font-medium text-muted-foreground" : "mt-1 text-3xl font-semibold text-primary"}>
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </CardContent>
  </Card>
);

const ScientificMetrics = () => {
  const { articles } = useArticles();

  const usageQuery = useQuery({
    queryKey: ["article-usage-totals"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("article_usage_totals");
      if (error) throw error;
      return (data ?? []) as UsageRow[];
    },
    staleTime: 60_000,
  });
  const citationQuery = useQuery({
    queryKey: ["article-citation-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("article_citation_counts")
        .select("article_id,source,citation_count,checked_at")
        .order("article_id");
      if (error) throw error;
      return (data ?? []) as CitationRow[];
    },
    staleTime: 60_000,
  });

  const ids = articles.map((a) => a.doi);
  const usage = summariseUsage(usageQuery.data, ids);
  const citations = CITATION_SOURCES.map((source) => ({
    ...source,
    summary: summariseCitations(citationQuery.data, source.key, ids),
  }));
  const years = publicationsByYear(articles);
  const number = (value: number | undefined) => (value === undefined ? NOT_AVAILABLE : value.toLocaleString("en-GB"));
  const sorted = [...articles].sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <Helmet>
        <title>Scientific metrics | Marine Notes Journal</title>
        <meta
          name="description"
          content="Measured usage, verified citations and yearly publication statistics for Marine Notes Journal, with its open metadata services."
        />
        <link rel="canonical" href="https://www.marinenotesjournal.com/metrics" />
      </Helmet>

      <h1 className="mb-3 font-academic text-4xl font-semibold tracking-tight">Scientific metrics</h1>
      <p className="mb-8 max-w-3xl text-muted-foreground">
        Every figure on this page is either counted by the journal itself or taken from a verified external source.
        Where no verified figure exists, the page says “{NOT_AVAILABLE}” rather than showing an estimate.
      </p>

      <section aria-label="Journal totals" className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Published articles" value={number(new Set(ids).size)} note="From the published article catalog" />
        <Stat label="Abstract views" value={number(usage?.totals.abstract_view)} />
        <Stat label="Full-text views" value={number(usage?.totals.fulltext_view)} />
        <Stat label="PDF downloads" value={number(usage?.totals.pdf_download)} />
      </section>
      {usageQuery.isError && (
        <p role="alert" className="-mt-6 mb-10 text-sm text-destructive">
          Usage figures could not be loaded at the moment.
        </p>
      )}
      {usage?.since && (
        <p className="-mt-6 mb-10 text-sm text-muted-foreground">
          Usage has been counted since {formatDate(usage.since)}. Earlier visits were not recorded.
        </p>
      )}

      <section aria-label="Citations" className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold">Citations</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {citations.map((source) => (
            <Card key={source.key}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{source.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p>
                  Citations: <strong>{number(source.summary?.total)}</strong>
                </p>
                <p>
                  Journal h-index: <strong>{number(source.summary?.hIndex)}</strong>
                </p>
                {source.summary && (
                  <p className="text-xs text-muted-foreground">
                    Covers {source.summary.articlesCovered} article(s) with a registered DOI, checked on{" "}
                    {formatDate(source.summary.checkedAt)}.
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
          Citation counts and the h-index are shown only when an external source reports them for an article's
          registered DOI. Articles without a registered DOI cannot be matched by these sources and are not counted.
        </p>
      </section>

      <section aria-label="Publications by year" className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold">Publications by year</h2>
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year of publication</TableHead>
                  <TableHead className="text-right">Articles</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {years.map((row) => (
                  <TableRow key={row.year}>
                    <TableCell>{row.year}</TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Metrics by article" className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold">Metrics by article</h2>
        <Card>
          <CardContent className="overflow-x-auto pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[16rem]">Article</TableHead>
                  <TableHead className="text-right">Abstract views</TableHead>
                  <TableHead className="text-right">Full-text views</TableHead>
                  <TableHead className="text-right">PDF downloads</TableHead>
                  <TableHead className="text-right">Citations</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((article) => {
                  const counts = usage?.byArticle.get(article.doi);
                  const cited = citations
                    .filter((s) => s.summary?.byArticle.has(article.doi))
                    .map((s) => `${s.summary!.byArticle.get(article.doi)} (${s.name})`);
                  const cell = (value: number | undefined) => (usage ? (value ?? 0).toLocaleString("en-GB") : "—");
                  return (
                    <TableRow key={article.doi}>
                      <TableCell>
                        <Link to={`/doi/${article.doi}`} className="text-primary hover:underline">
                          {article.title}
                        </Link>
                        <span className="block text-xs text-muted-foreground">
                          {article.doi} · {formatDate(article.publicationDate)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{cell(counts?.abstract_view)}</TableCell>
                      <TableCell className="text-right">{cell(counts?.fulltext_view)}</TableCell>
                      <TableCell className="text-right">{cell(counts?.pdf_download)}</TableCell>
                      <TableCell className="text-right">{cited.length ? cited.join(", ") : "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <p className="mt-3 text-xs text-muted-foreground">“—” means {NOT_AVAILABLE.toLowerCase()}.</p>
          </CardContent>
        </Card>
      </section>

      <section aria-label="How the figures are produced" className="mb-10">
        <h2 className="mb-4 text-2xl font-semibold">How the figures are produced</h2>
        <Card>
          <CardContent className="space-y-3 pt-6 text-sm leading-relaxed">
            <p>
              <strong>Usage.</strong> An abstract view is counted when an article page is opened, a full-text view when
              the PDF is opened from that page, and a download when the PDF is downloaded from it. Repeat actions by the
              same visitor within 30 seconds are counted once, and automated agents such as search engine crawlers are
              excluded, in line with the COUNTER Code of Practice. PDFs opened directly from another website are not
              counted.
            </p>
            <p>
              <strong>Privacy.</strong> The journal stores no names, email addresses or IP addresses for these counts.
              Each event holds only the article, the kind of event, the time and an anonymous code that changes every
              day.
            </p>
            <p>
              <strong>Citations.</strong> OpenAlex and OpenCitations are open citation indexes. Their figures are
              retrieved only for articles with a registered DOI. Integrations with OpenAIRE UsageCounts and Dimensions
              are prepared but not active, and no external indexing badge is displayed until the indexing is confirmed.
            </p>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Open metadata">
        <h2 className="mb-4 text-2xl font-semibold">Open metadata</h2>
        <Card>
          <CardContent className="space-y-3 pt-6 text-sm leading-relaxed">
            <p>
              Article metadata is openly available for harvesting and reuse. It is produced from the published article
              catalog and never includes unpublished or confidential submissions.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                OAI-PMH 2.0 endpoint (formats <code>oai_dc</code> and <code>oai_openaire</code>):{" "}
                <a href={`${OAI_BASE_URL}?verb=Identify`} className="break-all text-primary underline">
                  {OAI_BASE_URL}
                </a>
              </li>
              <li>
                Article metadata export (JSON):{" "}
                <a href={METADATA_EXPORT_URL} className="break-all text-primary underline">
                  {METADATA_EXPORT_URL}
                </a>
              </li>
              <li>
                Sitemap:{" "}
                <a href={SITEMAP_URL} className="break-all text-primary underline">
                  {SITEMAP_URL}
                </a>
              </li>
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default ScientificMetrics;

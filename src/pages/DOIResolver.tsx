import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDateLong } from "@/lib/utils";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download, ArrowLeft, Quote, Paperclip } from "lucide-react";
import type { Article } from "@/types/article";
import { PromotionAssistant } from "@/components/PromotionAssistant";
import ArticleCitations from "@/components/ArticleCitations";
import ArticleUsage from "@/components/ArticleUsage";
import { AuthorWithOrcid } from "@/components/AuthorWithOrcid";
import { useArticles } from "@/hooks/useArticles";
import { Helmet } from "react-helmet-async";
import { JOURNAL, scholarlyArticleJsonLd, toPublicArticle, type RawArticle } from "../../supabase/functions/_shared/journalMetadata";
import { trackArticleUsage } from "@/lib/usageTracking";

const DOIResolver = () => {
  const { doi } = useParams<{ doi: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { articles } = useArticles();
  const [article, setArticle] = useState<Article | null>(null);

  useEffect(() => {
    if (doi && articles.length > 0) {
      const found = articles.find(
        (a) => a.doi.toLowerCase() === doi.toLowerCase()
      );
      setArticle((found as unknown as Article) || null);
    }
  }, [doi, articles]);

  // Counts one abstract view per article opened; the backend ignores repeats and automated agents.
  const articleId = article?.doi;
  useEffect(() => {
    if (articleId) trackArticleUsage(articleId, "abstract_view", () => {
      void queryClient.invalidateQueries({ queryKey: ["article-usage-totals"] });
    });
  }, [articleId, queryClient]);

  if (!article) {
    return (
      <div className="container mx-auto px-4 py-20">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl text-destructive">Article Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">
              The Article ID <span className="font-mono font-semibold">{doi}</span> was not found in our database.
            </p>
            <Button onClick={() => navigate("/archive")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Browse Archive
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const record = toPublicArticle(article as unknown as RawArticle);
  const landingUrl = `${JOURNAL.baseUrl}/doi/${article.doi}`;
  const pdfFullUrl = article.pdfUrl.startsWith("http")
    ? article.pdfUrl
    : `https://www.marinenotesjournal.com${article.pdfUrl}`;

  return (
    <div className="container mx-auto px-4 py-12">
      <Helmet>
        <title>{article.title} | Marine Notes Journal</title>
        <meta name="description" content={article.abstract.substring(0, 160)} />
        <meta name="citation_title" content={article.title} />
        {record?.authors.flatMap((author, index) => [
          <meta key={`ca-${index}`} name="citation_author" content={author.name} />,
          ...(author.affiliation ? [<meta key={`ci-${index}`} name="citation_author_institution" content={author.affiliation} />] : []),
          ...(author.orcid ? [<meta key={`co-${index}`} name="citation_author_orcid" content={author.orcid} />] : []),
        ])}
        <meta name="citation_publication_date" content={article.publicationDate.replace(/-/g, "/")} />
        <meta name="citation_journal_title" content={JOURNAL.title} />
        <meta name="citation_journal_abbrev" content={JOURNAL.abbreviation} />
        <meta name="citation_issn" content={JOURNAL.issn} />
        <meta name="citation_volume" content={article.volume} />
        <meta name="citation_issue" content={article.issue} />
        {record?.firstPage && <meta name="citation_firstpage" content={record.firstPage} />}
        {record?.lastPage && <meta name="citation_lastpage" content={record.lastPage} />}
        {/* Only a registered DOI is declared; the journal's article ID is not a DOI. */}
        {record?.doi && <meta name="citation_doi" content={record.doi} />}
        <meta name="citation_abstract_html_url" content={landingUrl} />
        {article.pdfUrl && <meta name="citation_pdf_url" content={pdfFullUrl} />}
        <meta name="citation_publisher" content={JOURNAL.publisher} />
        <meta name="citation_language" content={record?.language ?? JOURNAL.language} />
        {record?.keywords.length ? <meta name="citation_keywords" content={record.keywords.join("; ")} /> : null}
        <meta name="DC.title" content={article.title} />
        {record?.authors.map((author) => (
          <meta key={`dc-${author.name}`} name="DC.creator" content={author.name} />
        ))}
        <meta name="DC.date" content={article.publicationDate} />
        <meta name="DC.publisher" content={JOURNAL.publisher} />
        <meta name="DC.source" content={`${JOURNAL.title}, ISSN ${JOURNAL.issn}`} />
        <meta name="DC.type" content="Text" />
        <meta name="DC.format" content="application/pdf" />
        <meta name="DC.rights" content={JOURNAL.licenseUrl} />
        <meta name="DC.identifier" content={record?.doi ? `https://doi.org/${record.doi}` : landingUrl} />
        <meta name="prism.issn" content={JOURNAL.issn} />
        <meta property="og:title" content={`${article.title} | Marine Notes Journal`} />
        <meta property="og:description" content={article.abstract.substring(0, 160)} />
        <meta property="og:url" content={landingUrl} />
        <meta property="og:type" content="article" />
        <link rel="canonical" href={landingUrl} />
        <link rel="license" href={JOURNAL.licenseUrl} />
        {record && (
          <script type="application/ld+json">{JSON.stringify(scholarlyArticleJsonLd(record))}</script>
        )}
      </Helmet>
      <Button 
        variant="ghost" 
        onClick={() => navigate("/archive")}
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Archive
      </Button>

      <Card className="max-w-4xl mx-auto">
        <CardHeader className="border-b">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-academic font-semibold tracking-tight mb-4">
                {article.title}
              </h1>
              <AuthorWithOrcid authors={article.authors} orcidIds={article.orcidIds} />
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="text-muted-foreground">
                  Volume {article.volume}, Issue {article.issue}
                </span>
                <span className="text-muted-foreground">
                  Published: {formatDateLong(article.publicationDate)}
                </span>
                <span className="bg-accent text-accent-foreground px-2 py-1 rounded">
                  {article.type}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-semibold">Article ID:</span>
            </div>
            <code className="text-lg font-mono text-primary">{article.doi}</code>
            {(article as any).externalDoi && (
              <div className="mt-2">
                <span className="font-semibold text-sm">DOI: </span>
                <a href={`https://doi.org/${(article as any).externalDoi}`} target="_blank" rel="noopener noreferrer" className="text-primary underline font-mono text-sm">
                  {(article as any).externalDoi}
                </a>
              </div>
            )}
            <p className="text-sm text-muted-foreground mt-2">
              Permanent link: {article.resolverUrl}
            </p>
            <p className="text-sm text-muted-foreground">
              Marine Notes Journal · ISSN 2979-8841 (Online)
              {article.pages ? ` · pp. ${article.pages}` : ""}
            </p>

          </div>

          <div className="mb-6">
            <h3 className="text-xl font-semibold mb-3">Abstract</h3>
            <p className="text-foreground leading-relaxed">{article.abstract}</p>
          </div>

          <div className="mb-6 p-4 border rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 mb-3">
              <Quote className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">How to Cite (APA Format)</h3>
            </div>
            <p className="font-mono text-sm leading-relaxed">
              {article.authors} ({new Date(article.publicationDate).getFullYear()}). {article.title}. <em>Marine Notes Journal</em>, <em>{article.volume}</em>({article.issue}){article.pages ? `, ${article.pages}` : ""}. {(article as any).externalDoi ? `https://doi.org/${(article as any).externalDoi}` : article.doi}
            </p>
          </div>

          <ArticleCitations articleId={article.doi} />
          <ArticleUsage articleId={article.doi} detailed />

          {article.supplementaryFiles && article.supplementaryFiles.length > 0 && (
            <div className="mb-6 p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Paperclip className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Supplementary Material</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Supporting files provided by the author(s), published alongside this article.
              </p>
              <div className="space-y-2">
                {article.supplementaryFiles.map((f, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 p-2 rounded-md bg-muted/50">
                    <span className="text-sm font-medium truncate flex-1">{f.name}</span>
                    <div className="flex gap-2 shrink-0">
                      <Button asChild size="sm" variant="outline">
                        <a href={f.url} target="_blank" rel="noopener noreferrer">
                          <FileText className="mr-1 h-3 w-3" /> View
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <a href={f.url} download>
                          <Download className="mr-1 h-3 w-3" /> Download
                        </a>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mb-6">
            <PromotionAssistant article={article} />
          </div>

          <div className="flex gap-4">
            <Button asChild size="lg">
              <a href={article.pdfUrl} download onClick={() => trackArticleUsage(article.doi, "pdf_download", () => {
                void queryClient.invalidateQueries({ queryKey: ["article-usage-totals"] });
              })}>
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href={article.pdfUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackArticleUsage(article.doi, "fulltext_view")}>
                <FileText className="mr-2 h-4 w-4" />
                View PDF
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DOIResolver;

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import articlesData from "@/data/articles.json";

export interface UnifiedArticle {
  id: number;
  doi: string;
  externalDoi?: string;
  title: string;
  authors: string;
  orcidIds?: string[];
  affiliations?: string[];
  type: string;
  publicationDate: string;
  pdfUrl: string;
  resolverUrl: string;
  volume: string;
  issue: string;
  abstract: string;
  keywords?: string[];
  pages?: string;
  supplementaryFiles?: { name: string; url: string }[];
}

function mapStaticArticles(): UnifiedArticle[] {
  return articlesData.articles.map((a) => ({
    id: a.id,
    doi: a.doi,
    title: a.title,
    authors: a.authors,
    orcidIds: a.orcidIds,
    affiliations: a.affiliations,
    type: a.type,
    publicationDate: a.publicationDate,
    pdfUrl: a.pdfUrl,
    resolverUrl: a.resolverUrl,
    volume: a.volume,
    issue: a.issue,
    abstract: a.abstract,
    keywords: (a as any).keywords || undefined,
    pages: (a as any).pages,
    supplementaryFiles: (a as any).supplementaryFiles || undefined,
  }));
}

async function fetchDbArticles(): Promise<UnifiedArticle[]> {
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .order("id", { ascending: true });

  if (error || !data) return [];

  return data.map((a: any) => ({
    id: 1000 + a.id,
    doi: a.doi,
    externalDoi: a.external_doi || undefined,
    title: a.title,
    authors: a.authors,
    orcidIds: a.orcid_ids || [],
    affiliations: Array.isArray(a.affiliations) ? a.affiliations : undefined,
    type: a.type,
    publicationDate: a.publication_date,
    pdfUrl: a.pdf_url || "",
    resolverUrl: a.resolver_url,
    volume: a.volume,
    issue: a.issue,
    abstract: a.abstract,
    keywords: Array.isArray(a.keywords) ? a.keywords : undefined,
    pages: a.pages || undefined,
    supplementaryFiles: Array.isArray(a.supplementary_files) ? a.supplementary_files : undefined,
  }));
}

export function useArticles() {
  const { data: dbArticles = [], isLoading } = useQuery({
    queryKey: ["db-articles"],
    queryFn: fetchDbArticles,
    staleTime: 30_000,
  });

  const staticArticles = mapStaticArticles();

  // Merge: static articles first, then DB articles (avoid DOI duplicates)
  const staticDois = new Set(staticArticles.map((a) => a.doi));
  const merged = [
    ...staticArticles,
    ...dbArticles.filter((a) => !staticDois.has(a.doi)),
  ];

  return { articles: merged, isLoading };
}

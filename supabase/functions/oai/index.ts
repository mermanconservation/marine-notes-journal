import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import catalog from "../_shared/publicArticles.json" with { type: "json" };
import { type RawArticle, toPublicArticles } from "../_shared/journalMetadata.ts";
import { handleOai } from "./oai.ts";

const BASE_URL = `${Deno.env.get("SUPABASE_URL")}/functions/v1/oai`;

/** Published articles saved in the database that are not yet in the committed catalog. */
async function databaseArticles(): Promise<RawArticle[]> {
  try {
    const key = Deno.env.get("SUPABASE_ANON_KEY")!;
    const response = await fetch(
      `${Deno.env.get("SUPABASE_URL")}/rest/v1/articles?select=doi,external_doi,title,authors,orcid_ids,type,publication_date,pdf_url,volume,issue,abstract,pages,supplementary_files&order=id.asc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(5000) },
    );
    if (!response.ok) return [];
    const rows = await response.json();
    return (rows as Record<string, unknown>[]).map((r) => ({
      doi: r.doi as string,
      externalDoi: r.external_doi as string | null,
      title: r.title as string,
      authors: r.authors as string,
      orcidIds: r.orcid_ids as string[] | null,
      type: r.type as string,
      publicationDate: r.publication_date as string,
      pdfUrl: r.pdf_url as string | null,
      volume: r.volume as string,
      issue: r.issue as string,
      abstract: r.abstract as string,
      pages: r.pages as string | null,
      supplementaryFiles: r.supplementary_files as { name?: string; url?: string }[] | null,
    }));
  } catch {
    return [];
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: { ...corsHeaders, Allow: "GET, POST" } });
  }

  const params = new URL(req.url).searchParams;
  if (req.method === "POST") {
    const form = new URLSearchParams(await req.text());
    for (const [key, value] of form) params.append(key, value);
  }

  // The committed catalog is the source of truth; database rows only add records it lacks.
  const articles = toPublicArticles([...(catalog.articles as RawArticle[]), ...(await databaseArticles())]);
  const xml = handleOai(params, articles, { baseUrl: BASE_URL });
  return new Response(xml, {
    headers: { ...corsHeaders, "Content-Type": "text/xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
});

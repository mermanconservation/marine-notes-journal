import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import catalog from "../_shared/publicArticles.json" with { type: "json" };
import { type PublicArticle, type RawArticle, toPublicArticles } from "../_shared/journalMetadata.ts";
import { anonymiseIp, clientIp, isAutomatedAgent, openaireTrackingUrl, USAGE_EVENTS, visitorHash } from "./usage.ts";

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("track"),
    articleId: z.string().min(1).max(120),
    event: z.enum(USAGE_EVENTS),
  }),
  z.object({ action: z.literal("refresh_citations") }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

/** Every published article: the committed catalog first, then database-only records. */
async function publishedArticles(db: ReturnType<typeof admin>): Promise<PublicArticle[]> {
  const { data } = await db
    .from("articles")
    .select("doi,external_doi,title,authors,orcid_ids,type,publication_date,pdf_url,volume,issue,abstract,pages");
  const rows: RawArticle[] = (data ?? []).map((r) => ({
    doi: r.doi,
    externalDoi: r.external_doi,
    title: r.title,
    authors: r.authors,
    orcidIds: r.orcid_ids,
    type: r.type,
    publicationDate: r.publication_date,
    pdfUrl: r.pdf_url,
    volume: r.volume,
    issue: r.issue,
    abstract: r.abstract,
    pages: r.pages,
  }));
  return toPublicArticles([...(catalog.articles as RawArticle[]), ...rows]);
}

async function track(req: Request, articleId: string, event: (typeof USAGE_EVENTS)[number]) {
  const userAgent = req.headers.get("user-agent") ?? "";
  if (isAutomatedAgent(userAgent)) return json({ counted: false, reason: "automated" });

  const db = admin();
  const article = (await publishedArticles(db)).find((a) => a.articleId.toLowerCase() === articleId.toLowerCase());
  if (!article) return json({ error: "Unknown article." }, 404);

  const ip = clientIp(req.headers.get("x-forwarded-for"));
  const hash = await visitorHash(
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    ip,
    userAgent,
    new Date().toISOString().slice(0, 10),
  );
  const { data: counted, error } = await db.rpc("record_article_usage", {
    _article_id: article.articleId,
    _event_type: event,
    _visitor_hash: hash,
  });
  if (error) {
    console.error("usage not recorded:", error.message);
    return json({ error: "The event could not be recorded." }, 500);
  }
  if (!counted) return json({ counted: false, reason: "repeat" });

  // Optional: report the same event to OpenAIRE once an administrator has entered its credentials.
  const { data: openaire } = await db
    .from("metrics_integrations")
    .select("enabled,config")
    .eq("key", "openaire_usagecounts")
    .maybeSingle();
  const siteId = String(openaire?.config?.siteId ?? "").trim();
  const token = String(openaire?.config?.token ?? "").trim();
  if (openaire?.enabled && siteId && token) {
    try {
      await fetch(
        openaireTrackingUrl({
          siteId,
          token,
          event,
          title: article.title,
          landingPageUrl: article.landingPageUrl,
          pdfUrl: article.pdfUrl,
          oaiIdentifier: article.oaiIdentifier,
          userAgent,
          anonymisedIp: anonymiseIp(ip),
        }),
        { signal: AbortSignal.timeout(4000) },
      );
    } catch (e) {
      console.error("OpenAIRE usage report failed:", (e as Error).name);
    }
  }
  return json({ counted: true });
}

async function citationCount(source: string, doi: string): Promise<number | null> {
  const options = { headers: { "User-Agent": "MarineNotesJournal/1.0 (mailto:editor@marinenotesjournal.com)" }, signal: AbortSignal.timeout(10000) };
  if (source === "openalex") {
    const r = await fetch(`https://api.openalex.org/works/https://doi.org/${encodeURI(doi)}?select=cited_by_count&mailto=editor@marinenotesjournal.com`, options);
    if (!r.ok) return null;
    const count = (await r.json())?.cited_by_count;
    return Number.isInteger(count) ? count : null;
  }
  const r = await fetch(`https://api.opencitations.net/index/v2/citation-count/doi:${encodeURI(doi)}`, options);
  if (!r.ok) return null;
  const count = Number((await r.json())?.[0]?.count);
  return Number.isInteger(count) ? count : null;
}

async function refreshCitations(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const db = admin();
  const { data: user } = await db.auth.getUser(token);
  if (!user?.user) return json({ error: "Sign in as an administrator." }, 401);
  const { data: isAdmin } = await db.rpc("has_role", { _user_id: user.user.id, _role: "admin" });
  if (!isAdmin) return json({ error: "Administrator access is required." }, 403);

  const { data: settings } = await db.from("metrics_integrations").select("key,enabled").in("key", ["openalex", "opencitations"]);
  const sources = (settings ?? []).filter((s) => s.enabled).map((s) => s.key);
  if (sources.length === 0) return json({ sources: [], articlesWithDoi: 0, updated: 0, unavailable: 0 });

  const withDoi = (await publishedArticles(db)).filter((a) => a.doi);
  let updated = 0;
  let unavailable = 0;
  for (const article of withDoi) {
    for (const source of sources) {
      let count: number | null = null;
      try {
        count = await citationCount(source, article.doi!);
      } catch {
        count = null;
      }
      // A source that does not know the DOI yields no figure; nothing is assumed in its place.
      if (count === null) {
        unavailable++;
        continue;
      }
      const { error } = await db.from("article_citation_counts").upsert({
        article_id: article.articleId,
        source,
        doi: article.doi!,
        citation_count: count,
        checked_at: new Date().toISOString(),
      });
      if (error) unavailable++;
      else updated++;
    }
  }
  return json({ sources, articlesWithDoi: withDoi.length, updated, unavailable });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    if (parsed.data.action === "track") return await track(req, parsed.data.articleId, parsed.data.event);
    return await refreshCitations(req);
  } catch (e) {
    console.error("scientific-metrics failed:", (e as Error).message);
    return json({ error: "Unexpected error." }, 500);
  }
});

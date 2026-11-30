import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { timingSafeEqual } from "https://deno.land/std@0.224.0/crypto/timing_safe_equal.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { normalizeArticleType } from "../_shared/articleType.ts";
import { nextArticleId } from "../_shared/articleIds.ts";
import publicArticles from "../_shared/publicArticles.json" with { type: "json" };
import { volumeYear } from "../_shared/volumeYear.ts";

function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, "").trim();
}

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  return timingSafeEqual(aBytes, bBytes);
}

function validateArticle(article: any, requireDoi: boolean): { valid: boolean; error?: string } {
  if (!article || typeof article !== "object") return { valid: false, error: "Missing article data" };

  if (requireDoi) {
    if (typeof article.doi !== "string" || (!/^MNJ-\d{4}-\d{3}$/.test(article.doi) && !/^10\.\d{4,}\//.test(article.doi))) {
      return { valid: false, error: "Invalid DOI format" };
    }
  }

  if (typeof article.title !== "string" || article.title.length < 5 || article.title.length > 500) {
    return { valid: false, error: "Title must be between 5 and 500 characters" };
  }
  if (typeof article.authors !== "string" || article.authors.length < 2 || article.authors.length > 1000) {
    return { valid: false, error: "Authors must be between 2 and 1000 characters" };
  }
  if (!normalizeArticleType(article.type)) {
    return { valid: false, error: "Invalid article type" };
  }
  if (typeof article.abstract !== "string" || article.abstract.length < 10 || article.abstract.length > 10000) {
    return { valid: false, error: "Abstract must be between 10 and 10000 characters" };
  }
  if (typeof article.volume !== "string" || !/^\d+$/.test(article.volume)) {
    return { valid: false, error: "Volume must be a number" };
  }
  if (typeof article.issue !== "string" || !/^\d+$/.test(article.issue)) {
    return { valid: false, error: "Issue must be a number" };
  }
  if (article.publicationDate && (typeof article.publicationDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(article.publicationDate))) {
    return { valid: false, error: "Invalid publication date format" };
  }
  if (article.orcidIds) {
    if (!Array.isArray(article.orcidIds)) return { valid: false, error: "ORCID IDs must be an array" };
    for (const oid of article.orcidIds) {
      if (typeof oid !== "string" || (oid.length > 0 && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(oid))) {
        return { valid: false, error: "Invalid ORCID ID format" };
      }
    }
  }
  if (article.pages != null && typeof article.pages !== "string") {
    return { valid: false, error: "Pages must be a string (e.g. '1-15')" };
  }
  if (article.supplementaryFiles != null) {
    if (!Array.isArray(article.supplementaryFiles) || article.supplementaryFiles.length > 20) {
      return { valid: false, error: "Supplementary files must be an array of up to 20 items" };
    }
    for (const f of article.supplementaryFiles) {
      if (!f || typeof f.name !== "string" || f.name.length < 1 || f.name.length > 200 ||
          typeof f.url !== "string" || f.url.length > 1000 ||
          !/^(https?:\/\/|\/)/.test(f.url)) {
        return { valid: false, error: "Invalid supplementary file entry" };
      }
    }
  }
  return { valid: true };
}

function sanitizeArticle(article: any) {
  return {
    title: stripHtml(article.title),
    authors: stripHtml(article.authors),
    abstract: stripHtml(article.abstract),
    type: normalizeArticleType(article.type),
    volume: article.volume,
    issue: article.issue,
    publicationDate: article.publicationDate,
    orcidIds: (article.orcidIds || []).filter((id: string) => id.length > 0),
    doi: article.doi,
    pdfUrl: article.pdfUrl,
    externalDoi: article.externalDoi || null,
    pages: article.pages || null,
    supplementaryFiles: (article.supplementaryFiles || []).map((f: any) => ({
      name: stripHtml(f.name),
      url: f.url,
    })),
  };
}

function mapDbError(error: any): { message: string; status: number } {
  console.error("Database error:", { code: error?.code, hint: error?.hint });
  const code = error?.code;
  if (code === "23505") return { message: "An article with this DOI already exists", status: 409 };
  if (code === "23502") return { message: "A required field is missing", status: 400 };
  if (code === "23503") return { message: "Invalid reference", status: 400 };
  return { message: "Unable to process request", status: 500 };
}

// Publish only files explicitly attached to the article, never the private submission folder.
async function archiveSupplementaryFiles(client: ReturnType<typeof createClient>, clean: ReturnType<typeof sanitizeArticle>) {
  const origin = new URL(Deno.env.get("SUPABASE_URL") || "").origin;
  return await Promise.all(clean.supplementaryFiles.map(async (file: { name: string; url: string }, index: number) => {
    const url = new URL(file.url, origin);
    const prefix = "/storage/v1/object/public/manuscript-submissions/";
    if (url.origin !== origin || !url.pathname.startsWith(prefix)) return file;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    const { data, error } = await client.storage.from("manuscript-submissions").download(path);
    if (error || !data) throw new Error("Could not copy a supplementary file for publication.");
    const name = (path.split("/").pop() || `file-${index + 1}`).replace(/[^\w.-]/g, "-");
    const destination = `${volumeYear(clean.volume)}/supplementary/${clean.doi}-${index + 1}-${name}`;
    const uploaded = await client.storage.from("manuscripts").upload(destination, data, { contentType: data.type || "application/octet-stream", upsert: true });
    if (uploaded.error) throw new Error("Could not publish a supplementary file.");
    return { name: file.name, url: client.storage.from("manuscripts").getPublicUrl(destination).data.publicUrl };
  }));
}

function errorResponse(msg: string, status: number) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { passcode, article, action } = await req.json();

    const editorPasscode = Deno.env.get("EDITOR_PASSCODE");
    if (!editorPasscode || typeof passcode !== "string" || !constantTimeEqual(passcode, editorPasscode)) {
      return errorResponse("Invalid passcode", 401);
    }

    const backendUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!backendUrl || !serviceKey) return errorResponse("Publication service is unavailable", 500);
    const supabase = createClient(backendUrl, serviceKey);

    if (action === "get-next-doi") {
      const { data: articles, error } = await supabase
        .from("articles")
        .select("doi");
      if (error) return errorResponse("Could not check existing article IDs", 500);
      const { doi, nextNum } = nextArticleId([
        ...publicArticles.articles.map(a => a.doi),
        ...(articles || []).map(a => a.doi),
      ], new Date().getFullYear());
      return new Response(JSON.stringify({ doi, nextNum }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "upload-pdf") {
      const { fileName, fileData } = article || {};
      if (typeof fileName !== "string" || typeof fileData !== "string") {
        return errorResponse("Invalid file data", 400);
      }
      if (fileName.length > 200 || !/^[\w\-\/\.]+$/.test(fileName)) {
        return errorResponse("Invalid file name", 400);
      }
      const bytes = Uint8Array.from(atob(fileData), (c) => c.charCodeAt(0));
      if (bytes.length > 50 * 1024 * 1024) {
        return errorResponse("File too large (max 50MB)", 400);
      }

      // Verify PDF magic bytes (%PDF-)
      if (bytes.length < 5 ||
          bytes[0] !== 0x25 || bytes[1] !== 0x50 ||
          bytes[2] !== 0x44 || bytes[3] !== 0x46 || bytes[4] !== 0x2D) {
        return errorResponse("File is not a valid PDF", 400);
      }

      const { error } = await supabase.storage
        .from("manuscripts")
        .upload(fileName, bytes, { contentType: "application/pdf", upsert: true });

      if (error) {
        console.error("Storage error:", { code: error?.statusCode, message: error?.message?.substring(0, 50) });
        return errorResponse("Failed to upload file", 500);
      }

      const { data: urlData } = supabase.storage.from("manuscripts").getPublicUrl(fileName);
      return new Response(JSON.stringify({ url: urlData.publicUrl }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list-articles") {
      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        const mapped = mapDbError(error);
        return errorResponse(mapped.message, mapped.status);
      }

      const staticArticles = publicArticles.articles.map(a => ({
        id: -a.id, doi: a.doi, title: a.title, authors: a.authors,
        orcid_ids: a.orcidIds, type: a.type, publication_date: a.publicationDate,
        pdf_url: a.pdfUrl, resolver_url: a.resolverUrl, volume: a.volume,
        issue: a.issue, abstract: a.abstract, pages: a.pages,
        supplementary_files: "supplementaryFiles" in a ? a.supplementaryFiles : [], is_static: true,
      }));
      const dbDois = new Set((data || []).map((a: any) => a.doi));
      const merged = [
        ...staticArticles.filter((s) => !dbDois.has(s.doi)),
        ...(data || []),
      ];

      return new Response(JSON.stringify({ articles: merged }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "publish") {
      const validation = validateArticle(article, true);
      if (!validation.valid) return errorResponse(validation.error || "Invalid article data", 400);
      const clean = sanitizeArticle(article);
      if (publicArticles.articles.some(a => a.doi === clean.doi)) {
        return errorResponse("This article ID is already published. Generate a new article ID before publishing.", 409);
      }
      clean.supplementaryFiles = await archiveSupplementaryFiles(supabase, clean);

      const { data, error } = await supabase.from("articles").insert({
        doi: clean.doi,
        title: clean.title,
        authors: clean.authors,
        orcid_ids: clean.orcidIds,
        type: clean.type,
        publication_date: clean.publicationDate || new Date().toISOString().split("T")[0],
        pdf_url: clean.pdfUrl,
        resolver_url: `https://www.marinenotesjournal.com/doi/${clean.doi}`,
        volume: clean.volume,
        issue: clean.issue,
        abstract: clean.abstract,
        external_doi: clean.externalDoi,
        pages: clean.pages,
        supplementary_files: clean.supplementaryFiles,
      }).select().single();

      if (error) {
        const mapped = mapDbError(error);
        return errorResponse(mapped.message, mapped.status);
      }

      return new Response(JSON.stringify({ success: true, article: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "update") {
      if (article?.id == null || typeof article.id !== "number") {
        return errorResponse("Invalid article ID", 400);
      }
      if (article.id < 0) {
        return errorResponse("Static articles cannot be edited through the database", 400);
      }
      const validation = validateArticle(article, false);
      if (!validation.valid) return errorResponse(validation.error || "Invalid article data", 400);
      const clean = sanitizeArticle(article);
      // Use the saved ID, not an editor-supplied identifier, for supplementary paths.
      const { data: existing, error: lookupError } = await supabase.from("articles").select("doi").eq("id", article.id).maybeSingle();
      if (lookupError || !existing) return errorResponse("Article not found", 404);
      clean.doi = existing.doi;
      if (article.supplementaryFiles != null) clean.supplementaryFiles = await archiveSupplementaryFiles(supabase, clean);

      const updatePayload: any = {
        title: clean.title,
        authors: clean.authors,
        orcid_ids: clean.orcidIds,
        type: clean.type,
        publication_date: clean.publicationDate,
        volume: clean.volume,
        issue: clean.issue,
        abstract: clean.abstract,
        pages: clean.pages,
      };
      if (clean.pdfUrl) updatePayload.pdf_url = clean.pdfUrl;
      if (article.supplementaryFiles != null) updatePayload.supplementary_files = clean.supplementaryFiles;

      const { data, error } = await supabase.from("articles")
        .update(updatePayload)
        .eq("id", article.id)
        .select()
        .maybeSingle();

      if (error) {
        const mapped = mapDbError(error);
        return errorResponse(mapped.message, mapped.status);
      }

      return new Response(JSON.stringify({ success: true, article: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      const { doi } = article || {};
      if (!doi) return errorResponse("DOI is required", 400);
      const { error } = await supabase.from("articles").delete().eq("doi", doi);
      if (error) {
        const mapped = mapDbError(error);
        return errorResponse(mapped.message, mapped.status);
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return errorResponse("Unknown action", 400);
  } catch (err) {
    console.error("Unhandled error:", err instanceof Error ? err.message : "unknown");
    return errorResponse("An unexpected error occurred", 500);
  }
});

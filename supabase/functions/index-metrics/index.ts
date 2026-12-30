import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callerIsAdmin } from "./access.ts";
import { normaliseOpenAlex } from "./metrics.ts";
const Body = z.object({ provider: z.literal("openalex") }).strict();
let cached: ReturnType<typeof normaliseOpenAlex> = null;
let cachedUntil = 0;
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
// Public catalogue data only. The host and source are fixed; no caller-supplied URLs or credentials are used.
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authorization = req.headers.get("authorization");
  if (!authorization) return json({ error: "Sign in as an administrator." }, 401);
  const caller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  if (!(await callerIsAdmin(caller))) return json({ error: "Administrator access is required." }, 403);
  const input = Body.safeParse(await req.json().catch(() => null));
  if (!input.success) return json({ error: "Choose the supported OpenAlex connection" }, 400);
  if (cached && Date.now() < cachedUntil) return json({ status: "available", metrics: cached });
  try {
    const response = await fetch("https://api.openalex.org/sources/S7407165104", { signal: AbortSignal.timeout(10000), redirect: "error", headers: { "User-Agent": "MarineNotesJournal/1.0 (mailto:editor@marinenotesjournal.com)" } });
    if (!response.ok) return json({ status: "unavailable", metrics: null });
    const metrics = normaliseOpenAlex(await response.json(), new Date().toISOString());
    if (!metrics) return json({ status: "unavailable", metrics: null });
    cached = metrics;
    cachedUntil = Date.now() + 15 * 60 * 1000;
    return json({ status: "available", metrics });
  } catch {
    return json({ status: "unavailable", metrics: null });
  }
});

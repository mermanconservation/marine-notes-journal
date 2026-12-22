import { assert, assertEquals, assertNotEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { anonymiseIp, clientIp, isAutomatedAgent, openaireTrackingUrl, visitorHash } from "./usage.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

Deno.test("automated agents are excluded and ordinary browsers are counted", () => {
  for (const ua of ["", "curl/8.5.0", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", CHROME.replace("Chrome", "HeadlessChrome"), "python-requests/2.31"]) {
    assert(isAutomatedAgent(ua), ua);
  }
  assert(!isAutomatedAgent(CHROME));
  assert(!isAutomatedAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"));
});

Deno.test("the visitor code is stable within a day, changes daily and hides the address", async () => {
  const a = await visitorHash("secret", "203.0.113.7", CHROME, "2026-12-22");
  assertEquals(a, await visitorHash("secret", "203.0.113.7", CHROME, "2026-12-22"));
  assertNotEquals(a, await visitorHash("secret", "203.0.113.7", CHROME, "2026-12-23"));
  assertNotEquals(a, await visitorHash("secret", "203.0.113.8", CHROME, "2026-12-22"));
  assert(!a.includes("203"));
});

Deno.test("addresses are shortened before they leave the journal", () => {
  assertEquals(clientIp("203.0.113.7, 10.0.0.1"), "203.0.113.7");
  assertEquals(anonymiseIp("203.0.113.7"), "203.0.0.0");
  assertEquals(anonymiseIp("2001:db8::1"), undefined);
});

Deno.test("OpenAIRE requests carry the OAI identifier and mark downloads", () => {
  const base = { siteId: "42", token: "t", title: "T", landingPageUrl: "https://j/doi/A", pdfUrl: "https://j/a.pdf", oaiIdentifier: "oai:j:A", userAgent: CHROME };
  const view = new URL(openaireTrackingUrl({ ...base, event: "abstract_view" }));
  assertEquals(view.searchParams.get("url"), "https://j/doi/A");
  assertEquals(view.searchParams.get("download"), null);
  assertEquals(view.searchParams.get("cip"), null);
  assertEquals(JSON.parse(view.searchParams.get("cvar")!), { "1": ["oaipmhID", "oai:j:A"] });
  const download = new URL(openaireTrackingUrl({ ...base, event: "pdf_download", anonymisedIp: "203.0.0.0" }));
  assertEquals(download.searchParams.get("download"), "https://j/a.pdf");
  assertEquals(download.searchParams.get("cip"), "203.0.0.0");
});

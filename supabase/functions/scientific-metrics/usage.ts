/** Usage-counting rules shared by the tracking endpoint and its tests. */
export const USAGE_EVENTS = ["abstract_view", "fulltext_view", "pdf_download"] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];

// Automated agents are excluded from usage counts, as the COUNTER Code of Practice requires.
const BOT_PATTERN =
  /bot|crawl|spider|slurp|scrap|fetch|harvest|archiv|index|monitor|preview|validator|checker|headless|phantom|puppeteer|playwright|selenium|lighthouse|pingdom|uptime|curl|wget|python|java\/|okhttp|go-http|httpclient|libwww|axios|node|postman|insomnia|facebookexternalhit|whatsapp|telegram|slack|discord|feed|reader|scan|probe|bingpreview|mediapartners|adsbot|yandex|baidu|duckduck|semrush|ahrefs|mj12|dotbot|petal|gptbot|claude|anthropic|perplexity|ccbot|bytespider|amazonbot|applebot|google-/i;

export function isAutomatedAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? "").trim();
  return ua.length < 20 || BOT_PATTERN.test(ua);
}

/** First forwarded address, the visitor's own. */
export function clientIp(forwardedFor: string | null | undefined): string {
  return (forwardedFor ?? "").split(",")[0].trim();
}

/** Keeps only the network half of an IPv4 address; other address forms are withheld entirely. */
export function anonymiseIp(ip: string): string | undefined {
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return undefined;
  return `${parts[0]}.${parts[1]}.0.0`;
}

/**
 * Anonymous code that changes every day. It lets repeat clicks be recognised
 * without storing the address or browser of any visitor.
 */
export async function visitorHash(secret: string, ip: string, userAgent: string, day: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${day}|${ip}|${userAgent}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

/** Request to OpenAIRE's usage statistics service, following its tracker specification. */
export function openaireTrackingUrl(input: {
  siteId: string;
  token: string;
  event: UsageEvent;
  title: string;
  landingPageUrl: string;
  pdfUrl?: string;
  oaiIdentifier: string;
  userAgent: string;
  anonymisedIp?: string;
}): string {
  const url = new URL("https://analytics.openaire.eu/piwik.php");
  const isFile = input.event !== "abstract_view" && input.pdfUrl;
  url.searchParams.set("idsite", input.siteId);
  url.searchParams.set("rec", "1");
  url.searchParams.set("token_auth", input.token);
  url.searchParams.set("action_name", input.title);
  url.searchParams.set("ua", input.userAgent);
  url.searchParams.set("url", isFile ? input.pdfUrl! : input.landingPageUrl);
  if (isFile) url.searchParams.set("download", input.pdfUrl!);
  if (input.anonymisedIp) url.searchParams.set("cip", input.anonymisedIp);
  url.searchParams.set("cvar", JSON.stringify({ "1": ["oaipmhID", input.oaiIdentifier] }));
  return url.toString();
}

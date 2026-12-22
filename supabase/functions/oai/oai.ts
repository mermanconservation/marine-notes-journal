/**
 * OAI-PMH 2.0 data provider for Marine Notes Journal.
 * Pure request handling: given the published records and the request
 * arguments it returns the XML response, so it can be tested without a server.
 */
import { JOURNAL, oaiIdentifier, type PublicArticle } from "../_shared/journalMetadata.ts";

export const PAGE_SIZE = 100;
export const METADATA_FORMATS = [
  {
    prefix: "oai_dc",
    schema: "http://www.openarchives.org/OAI/2.0/oai_dc.xsd",
    namespace: "http://www.openarchives.org/OAI/2.0/oai_dc/",
  },
  {
    prefix: "oai_openaire",
    schema: "https://www.openaire.eu/schema/repo-lit/4.0/openaire.xsd",
    namespace: "http://namespace.openaire.eu/schema/oaire/",
  },
] as const;

const OPEN_ACCESS_URI = "http://purl.org/coar/access_right/c_abf2";
const VERSION_OF_RECORD_URI = "http://purl.org/coar/version/c_970fb48d4fbd8a85";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

interface OaiOptions {
  baseUrl: string;
  now?: Date;
  pageSize?: number;
}

class OaiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export function escapeXml(value: string): string {
  return value
    // Characters that XML 1.0 does not allow.
    .replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const el = (name: string, value: string | undefined, attrs = "") =>
  value ? `<${name}${attrs}>${escapeXml(value)}</${name}>` : "";

export function setsOf(article: PublicArticle): string[] {
  return ["openaire", `volume_${article.volume}`];
}

export function listSets(articles: PublicArticle[]): { spec: string; name: string }[] {
  const volumes = [...new Set(articles.map((a) => a.volume))].sort((a, b) => Number(a) - Number(b));
  return [
    { spec: "openaire", name: "OpenAIRE" },
    ...volumes.map((v) => ({ spec: `volume_${v}`, name: `Volume ${v}` })),
  ];
}

/** COAR resource type for the published article category. */
export function resourceType(articleType: string): { uri: string; label: string } {
  const type = articleType.toLowerCase();
  if (type.includes("review")) return { uri: "http://purl.org/coar/resource_type/c_dcae04bc", label: "review article" };
  if (type.startsWith("research")) return { uri: "http://purl.org/coar/resource_type/c_2df8fbb1", label: "research article" };
  return { uri: "http://purl.org/coar/resource_type/c_6501", label: "journal article" };
}

function sourceCitation(a: PublicArticle): string {
  const pages = a.firstPage ? `; ${a.firstPage}${a.lastPage ? `-${a.lastPage}` : ""}` : "";
  return `${JOURNAL.title}; Vol. ${a.volume} No. ${a.issue}${pages}`;
}

/** Number of pages, only when the published page range is numeric. */
export function pageCount(a: PublicArticle): number | undefined {
  const first = Number(a.firstPage);
  const last = Number(a.lastPage ?? a.firstPage);
  return Number.isInteger(first) && Number.isInteger(last) && first > 0 && last >= first ? last - first + 1 : undefined;
}

export function dublinCore(a: PublicArticle): string {
  return [
    `<oai_dc:dc xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai_dc/ http://www.openarchives.org/OAI/2.0/oai_dc.xsd">`,
    el("dc:title", a.title),
    ...a.authors.map((author) => el("dc:creator", author.name)),
    ...a.keywords.map((k) => el("dc:subject", k)),
    el("dc:description", a.abstract),
    el("dc:publisher", JOURNAL.publisher),
    el("dc:date", a.publicationDate),
    el("dc:type", "info:eu-repo/semantics/article"),
    el("dc:type", "info:eu-repo/semantics/publishedVersion"),
    el("dc:type", a.articleType),
    a.pdfUrl ? el("dc:format", "application/pdf") : "",
    // Harvesters must see complete citation tags without executing JavaScript.
    el("dc:identifier", a.metadataPageUrl),
    el("dc:identifier", a.pdfUrl),
    el("dc:identifier", a.landingPageUrl),
    a.doi ? el("dc:identifier", `https://doi.org/${a.doi}`) : "",
    el("dc:source", sourceCitation(a)),
    el("dc:source", JOURNAL.issn),
    el("dc:language", a.language === JOURNAL.language ? JOURNAL.languageIso6393 : a.language),
    el("dc:relation", a.pdfUrl),
    ...a.funding.map((f) => el("dc:contributor", f.funderName)),
    el("dc:rights", "info:eu-repo/semantics/openAccess"),
    el("dc:rights", JOURNAL.licenseUrl),
    `</oai_dc:dc>`,
  ].filter(Boolean).join("");
}

export function openaire(a: PublicArticle): string {
  const creators = a.authors.map((author) =>
    `<datacite:creator>${el("datacite:creatorName", author.name, ` nameType="Personal"`)}${
      author.orcid
        ? el("datacite:nameIdentifier", author.orcid, ` nameIdentifierScheme="ORCID" schemeURI="https://orcid.org"`)
        : ""
    }${el("datacite:affiliation", author.affiliation)}</datacite:creator>`
  ).join("");

  const funding = a.funding.map((f) =>
    `<oaire:fundingReference>${el("oaire:funderName", f.funderName)}${
      el("oaire:awardNumber", f.awardNumber)
    }</oaire:fundingReference>`
  ).join("");

  const related = [
    el("datacite:relatedIdentifier", JOURNAL.issn, ` relatedIdentifierType="ISSN" relationType="IsPartOf"`),
    ...a.supplementaryFiles.map((f) =>
      el("datacite:relatedIdentifier", f.url, ` relatedIdentifierType="URL" relationType="IsSupplementedBy"`)
    ),
    ...a.references.flatMap((r) =>
      r.doi
        ? [el("datacite:relatedIdentifier", r.doi, ` relatedIdentifierType="DOI" relationType="References"`)]
        : r.url
        ? [el("datacite:relatedIdentifier", r.url, ` relatedIdentifierType="URL" relationType="References"`)]
        : []
    ),
  ].join("");
  const pages = pageCount(a);

  const type = resourceType(a.articleType);
  return [
    `<oaire:resource xmlns:oaire="http://namespace.openaire.eu/schema/oaire/" xmlns:datacite="http://datacite.org/schema/kernel-4" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://namespace.openaire.eu/schema/oaire/ https://www.openaire.eu/schema/repo-lit/4.0/openaire.xsd">`,
    `<datacite:titles>${el("datacite:title", a.title, ` xml:lang="${escapeXml(a.language)}"`)}</datacite:titles>`,
    `<datacite:creators>${creators}</datacite:creators>`,
    `<datacite:contributors><datacite:contributor contributorType="HostingInstitution">${
      el("datacite:contributorName", JOURNAL.publisher, ` nameType="Organizational"`)
    }${
      el("datacite:nameIdentifier", JOURNAL.publisherRor, ` nameIdentifierScheme="ROR" schemeURI="https://ror.org"`)
    }</datacite:contributor></datacite:contributors>`,
    funding ? `<oaire:fundingReferences>${funding}</oaire:fundingReferences>` : "",
    // Retain the interactive article page as an alternate address.
    `<datacite:alternateIdentifiers>${
      el("datacite:alternateIdentifier", a.landingPageUrl, ` alternateIdentifierType="URL"`)
    }${a.doi ? el("datacite:alternateIdentifier", a.metadataPageUrl, ` alternateIdentifierType="URL"`) : ""}</datacite:alternateIdentifiers>`,
    related ? `<datacite:relatedIdentifiers>${related}</datacite:relatedIdentifiers>` : "",
    `<datacite:dates>${el("datacite:date", a.publicationDate, ` dateType="Issued"`)}</datacite:dates>`,
    el("dc:language", a.language === JOURNAL.language ? JOURNAL.languageIso6393 : a.language),
    el("dc:publisher", JOURNAL.publisher),
    el("oaire:resourceType", type.label, ` resourceTypeGeneral="literature" uri="${type.uri}"`),
    el("dc:description", a.abstract, ` xml:lang="${escapeXml(a.language)}"`),
    a.pdfUrl ? el("dc:format", "application/pdf") : "",
    a.doi
      ? el("datacite:identifier", a.doi, ` identifierType="DOI"`)
      : el("datacite:identifier", a.metadataPageUrl, ` identifierType="URL"`),
    el("datacite:rights", "open access", ` rightsURI="${OPEN_ACCESS_URI}"`),
    el("dc:source", sourceCitation(a)),
    el("dc:source", `ISSN ${JOURNAL.issn}`),
    a.keywords.length
      ? `<datacite:subjects>${a.keywords.map((k) => el("datacite:subject", k)).join("")}</datacite:subjects>`
      : "",
    el("oaire:licenseCondition", JOURNAL.licenseName, ` startDate="${a.publicationDate}" uri="${JOURNAL.licenseUrl}"`),
    pages ? `<datacite:sizes>${el("datacite:size", `${pages} ${pages === 1 ? "page" : "pages"}`)}</datacite:sizes>` : "",
    a.pdfUrl
      ? el("oaire:file", a.pdfUrl, ` accessRightsURI="${OPEN_ACCESS_URI}" mimeType="application/pdf" objectType="fulltext"`)
      : "",
    el("oaire:citationTitle", JOURNAL.title),
    el("oaire:citationVolume", a.volume),
    el("oaire:citationIssue", a.issue),
    el("oaire:citationStartPage", a.firstPage),
    el("oaire:citationEndPage", a.lastPage),
    el("oaire:version", "VoR", ` uri="${VERSION_OF_RECORD_URI}"`),
    el("dcterms:audience", "Researchers"),
    `</oaire:resource>`,
  ].filter(Boolean).join("");
}

function header(a: PublicArticle): string {
  return `<header>${el("identifier", a.oaiIdentifier)}${el("datestamp", a.datestamp)}${
    setsOf(a).map((s) => el("setSpec", s)).join("")
  }</header>`;
}

function record(a: PublicArticle, prefix: string): string {
  const metadata = prefix === "oai_openaire" ? openaire(a) : dublinCore(a);
  return `<record>${header(a)}<metadata>${metadata}</metadata></record>`;
}

function encodeToken(state: Record<string, unknown>): string {
  return btoa(JSON.stringify(state)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeToken(token: string): { p: string; s?: string; f?: string; u?: string; c: number } {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/");
    const state = JSON.parse(atob(padded + "=".repeat((4 - (padded.length % 4)) % 4)));
    if (
      typeof state?.p !== "string" || !Number.isInteger(state?.c) || state.c < 1 ||
      !METADATA_FORMATS.some((f) => f.prefix === state.p)
    ) throw new Error("invalid");
    return state;
  } catch {
    throw new OaiError("badResumptionToken", "The resumption token is invalid or has expired.");
  }
}

function requireOnly(args: Map<string, string>, allowed: string[], required: string[] = []) {
  for (const key of args.keys()) {
    if (key !== "verb" && !allowed.includes(key)) {
      throw new OaiError("badArgument", `The argument "${key}" is not allowed for this verb.`);
    }
  }
  for (const key of required) {
    if (!args.get(key)) throw new OaiError("badArgument", `The required argument "${key}" is missing.`);
  }
}

function requireFormat(prefix: string) {
  if (!METADATA_FORMATS.some((f) => f.prefix === prefix)) {
    throw new OaiError("cannotDisseminateFormat", `The metadata format "${prefix}" is not supported.`);
  }
}

function listing(verb: "ListIdentifiers" | "ListRecords", args: Map<string, string>, articles: PublicArticle[], pageSize: number) {
  let state: { p: string; s?: string; f?: string; u?: string; c: number };
  const token = args.get("resumptionToken");
  if (token !== undefined) {
    requireOnly(args, ["resumptionToken"]);
    state = decodeToken(token);
  } else {
    requireOnly(args, ["metadataPrefix", "from", "until", "set"], ["metadataPrefix"]);
    const from = args.get("from");
    const until = args.get("until");
    for (const [name, value] of [["from", from], ["until", until]] as const) {
      if (value !== undefined && (!DAY.test(value) || Number.isNaN(Date.parse(value)))) {
        throw new OaiError("badArgument", `"${name}" must be a UTC date in the form YYYY-MM-DD, the granularity this repository supports.`);
      }
    }
    if (from && until && from > until) throw new OaiError("badArgument", `"from" must not be later than "until".`);
    requireFormat(args.get("metadataPrefix")!);
    state = { p: args.get("metadataPrefix")!, s: args.get("set"), f: from, u: until, c: 0 };
  }

  const matches = articles.filter((a) =>
    (!state.s || setsOf(a).includes(state.s)) && (!state.f || a.datestamp >= state.f) && (!state.u || a.datestamp <= state.u)
  );
  if (matches.length === 0) throw new OaiError("noRecordsMatch", "No records match the given arguments.");
  if (state.c >= matches.length) throw new OaiError("badResumptionToken", "The resumption token is invalid or has expired.");

  const page = matches.slice(state.c, state.c + pageSize);
  const next = state.c + page.length;
  const items = page.map((a) => (verb === "ListRecords" ? record(a, state.p) : header(a))).join("");
  const split = matches.length > pageSize;
  const resumption = split
    ? `<resumptionToken completeListSize="${matches.length}" cursor="${state.c}">${
      next < matches.length ? encodeToken({ ...state, c: next }) : ""
    }</resumptionToken>`
    : "";
  return `<${verb}>${items}${resumption}</${verb}>`;
}

function respond(args: Map<string, string>, articles: PublicArticle[], options: Required<OaiOptions>): string {
  const verb = args.get("verb");
  switch (verb) {
    case "Identify": {
      requireOnly(args, []);
      const earliest = articles.reduce((min, a) => (a.datestamp < min ? a.datestamp : min), articles[0]?.datestamp ?? options.now.toISOString().slice(0, 10));
      return `<Identify>${el("repositoryName", JOURNAL.title)}${el("baseURL", options.baseUrl)}<protocolVersion>2.0</protocolVersion>${
        el("adminEmail", JOURNAL.adminEmail)
      }${el("earliestDatestamp", earliest)}<deletedRecord>no</deletedRecord><granularity>YYYY-MM-DD</granularity><description><oai-identifier xmlns="http://www.openarchives.org/OAI/2.0/oai-identifier" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai-identifier http://www.openarchives.org/OAI/2.0/oai-identifier.xsd"><scheme>oai</scheme>${
        el("repositoryIdentifier", JOURNAL.oaiRepositoryIdentifier)
      }<delimiter>:</delimiter>${el("sampleIdentifier", oaiIdentifier("MNJ-2026-001"))}</oai-identifier></description></Identify>`;
    }
    case "ListMetadataFormats": {
      requireOnly(args, ["identifier"]);
      const identifier = args.get("identifier");
      if (identifier !== undefined && !articles.some((a) => a.oaiIdentifier === identifier)) {
        throw new OaiError("idDoesNotExist", "No record has this identifier.");
      }
      return `<ListMetadataFormats>${
        METADATA_FORMATS.map((f) =>
          `<metadataFormat>${el("metadataPrefix", f.prefix)}${el("schema", f.schema)}${el("metadataNamespace", f.namespace)}</metadataFormat>`
        ).join("")
      }</ListMetadataFormats>`;
    }
    case "ListSets": {
      requireOnly(args, ["resumptionToken"]);
      if (args.has("resumptionToken")) throw new OaiError("badResumptionToken", "The resumption token is invalid or has expired.");
      return `<ListSets>${
        listSets(articles).map((s) => `<set>${el("setSpec", s.spec)}${el("setName", s.name)}</set>`).join("")
      }</ListSets>`;
    }
    case "GetRecord": {
      requireOnly(args, ["identifier", "metadataPrefix"], ["identifier", "metadataPrefix"]);
      const article = articles.find((a) => a.oaiIdentifier === args.get("identifier"));
      if (!article) throw new OaiError("idDoesNotExist", "No record has this identifier.");
      requireFormat(args.get("metadataPrefix")!);
      return `<GetRecord>${record(article, args.get("metadataPrefix")!)}</GetRecord>`;
    }
    case "ListIdentifiers":
    case "ListRecords":
      return listing(verb, args, articles, options.pageSize);
    default:
      throw new OaiError("badVerb", verb ? `"${verb}" is not a legal OAI-PMH verb.` : "The verb argument is missing.");
  }
}

/** Builds the complete OAI-PMH response document for one request. */
export function handleOai(params: URLSearchParams, articles: PublicArticle[], opts: OaiOptions): string {
  const options = { now: new Date(), pageSize: PAGE_SIZE, ...opts };
  const responseDate = options.now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const open = `<?xml version="1.0" encoding="UTF-8"?><OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/ http://www.openarchives.org/OAI/2.0/OAI-PMH.xsd"><responseDate>${responseDate}</responseDate>`;

  const args = new Map<string, string>();
  let body: string;
  let echo = true;
  try {
    for (const key of new Set(params.keys())) {
      if (params.getAll(key).length > 1) {
        throw new OaiError("badArgument", `The argument "${key}" is repeated.`);
      }
      args.set(key, params.get(key)!);
    }
    body = respond(args, articles, options);
  } catch (error) {
    if (!(error instanceof OaiError)) throw error;
    // The protocol requires the request element to carry no attributes for these two errors.
    echo = error.code !== "badVerb" && error.code !== "badArgument";
    body = `<error code="${error.code}">${escapeXml(error.message)}</error>`;
  }

  const attributes = echo
    ? [...args].map(([k, v]) => ` ${k}="${escapeXml(v)}"`).join("")
    : "";
  return `${open}<request${attributes}>${escapeXml(options.baseUrl)}</request>${body}</OAI-PMH>`;
}

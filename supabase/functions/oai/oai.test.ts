import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type RawArticle, toPublicArticles } from "../_shared/journalMetadata.ts";
import { handleOai } from "./oai.ts";

const raw = (n: number, extra: Partial<RawArticle> = {}): RawArticle => ({
  doi: `MNJ-2026-00${n}`,
  title: `Article ${n} <on> "reefs" & seagrass`,
  authors: "Jane Roe, John Doe",
  orcidIds: ["0000-0001-9181-0292", ""],
  type: "Research Article",
  publicationDate: `2026-0${n}-15`,
  pdfUrl: `/manuscripts/2026/a${n}.pdf`,
  volume: n > 2 ? "2" : "1",
  issue: "1",
  abstract: "An abstract.",
  pages: "1-5",
  ...extra,
});
const articles = toPublicArticles([raw(1), raw(2), raw(3), raw(4), raw(5)]);
const baseUrl = "https://example.org/oai";
const now = new Date("2026-12-22T08:00:00.123Z");
const ask = (query: string, pageSize = 2) => handleOai(new URLSearchParams(query), articles, { baseUrl, now, pageSize });
const token = (xml: string) => /<resumptionToken[^>]*>([^<]*)<\/resumptionToken>/.exec(xml)?.[1];

Deno.test("Identify reports the base URL, day granularity and a UTC response date", () => {
  const xml = ask("verb=Identify");
  assertStringIncludes(xml, "<baseURL>https://example.org/oai</baseURL>");
  assertStringIncludes(xml, "<granularity>YYYY-MM-DD</granularity>");
  assertStringIncludes(xml, "<earliestDatestamp>2026-01-15</earliestDatestamp>");
  assertStringIncludes(xml, "<responseDate>2026-12-22T08:00:00Z</responseDate>");
});

Deno.test("resumption tokens page through every record exactly once", () => {
  const seen: string[] = [];
  let xml = ask("verb=ListIdentifiers&metadataPrefix=oai_dc");
  assertStringIncludes(xml, 'completeListSize="5" cursor="0"');
  for (let guard = 0; guard < 10; guard++) {
    seen.push(...[...xml.matchAll(/<identifier>([^<]+)<\/identifier>/g)].map((m) => m[1]));
    const next = token(xml);
    if (!next) break;
    xml = ask(`verb=ListIdentifiers&resumptionToken=${next}`);
  }
  assertEquals(seen, articles.map((a) => a.oaiIdentifier));
  assertStringIncludes(xml, 'cursor="4"></resumptionToken>');
});

Deno.test("from and until harvest incrementally by datestamp", () => {
  const xml = ask("verb=ListIdentifiers&metadataPrefix=oai_dc&from=2026-02-15&until=2026-03-15", 100);
  assertEquals([...xml.matchAll(/<identifier>/g)].length, 2);
  assert(!xml.includes("resumptionToken"));
});

Deno.test("the openaire set holds every open-access article and volume sets filter", () => {
  assertEquals([...ask("verb=ListIdentifiers&metadataPrefix=oai_openaire&set=openaire", 100).matchAll(/<identifier>/g)].length, 5);
  assertEquals([...ask("verb=ListIdentifiers&metadataPrefix=oai_dc&set=volume_2", 100).matchAll(/<identifier>/g)].length, 3);
});

Deno.test("protocol errors use the codes the specification defines", () => {
  const cases: [string, string][] = [
    ["verb=Nope", "badVerb"],
    ["", "badVerb"],
    ["verb=Identify&extra=1", "badArgument"],
    ["verb=ListRecords", "badArgument"],
    ["verb=ListRecords&metadataPrefix=oai_dc&from=2026-01-01T00:00:00Z", "badArgument"],
    ["verb=ListRecords&metadataPrefix=oai_dc&from=2026-05-01&until=2026-01-01", "badArgument"],
    ["verb=ListRecords&metadataPrefix=oai_dc&resumptionToken=abc", "badArgument"],
    ["verb=ListRecords&metadataPrefix=marc21", "cannotDisseminateFormat"],
    ["verb=ListRecords&resumptionToken=not-a-token", "badResumptionToken"],
    ["verb=ListRecords&metadataPrefix=oai_dc&from=2030-01-01", "noRecordsMatch"],
    ["verb=ListRecords&metadataPrefix=oai_dc&set=unknown", "noRecordsMatch"],
    ["verb=GetRecord&identifier=oai:marinenotesjournal.com:NONE&metadataPrefix=oai_dc", "idDoesNotExist"],
    ["verb=GetRecord&identifier=oai:marinenotesjournal.com:MNJ-2026-001&metadataPrefix=x", "cannotDisseminateFormat"],
    ["verb=ListMetadataFormats&identifier=missing", "idDoesNotExist"],
  ];
  for (const [query, code] of cases) assertStringIncludes(ask(query), `<error code="${code}">`, query);
  assertStringIncludes(ask("verb=Nope"), "<request>https://example.org/oai</request>");
});

Deno.test("the internal article ID is never emitted as a DOI", () => {
  const xml = ask("verb=GetRecord&identifier=oai:marinenotesjournal.com:MNJ-2026-001&metadataPrefix=oai_openaire");
  assertStringIncludes(xml, '<datacite:identifier identifierType="URL">https://www.marinenotesjournal.com/articles/MNJ-2026-001.html</datacite:identifier>');
  assert(!xml.includes('identifierType="DOI"'));
  assert(!xml.includes("doi.org"));
});

Deno.test("a registered DOI and ORCID are emitted, and markup in text is escaped", () => {
  const [withDoi] = toPublicArticles([raw(1, { externalDoi: "https://doi.org/10.1234/mnj.1" })]);
  const xml = handleOai(new URLSearchParams("verb=ListRecords&metadataPrefix=oai_openaire"), [withDoi], { baseUrl, now });
  assertStringIncludes(xml, '<datacite:identifier identifierType="DOI">10.1234/mnj.1</datacite:identifier>');
  assertStringIncludes(xml, ">0000-0001-9181-0292</datacite:nameIdentifier>");
  assertEquals([...xml.matchAll(/nameIdentifierScheme="ORCID"/g)].length, 1);
  assertStringIncludes(xml, "Article 1 &lt;on&gt; &quot;reefs&quot; &amp; seagrass");
});

Deno.test("printed keywords become subjects in both public metadata formats", () => {
  const [withKeywords] = toPublicArticles([raw(1, { keywords: ["Killer whale", "Orcinus orca", "incidents"] })]);
  for (const prefix of ["oai_dc", "oai_openaire"]) {
    const xml = handleOai(
      new URLSearchParams(`verb=GetRecord&metadataPrefix=${prefix}&identifier=oai:marinenotesjournal.com:MNJ-2026-001`),
      [withKeywords],
      { baseUrl, now },
    );
    const tag = prefix === "oai_dc" ? "dc:subject" : "datacite:subject";
    assertStringIncludes(xml, `<${tag}>Killer whale</${tag}>`);
    assertStringIncludes(xml, `<${tag}>Orcinus orca</${tag}>`);
    assertStringIncludes(xml, `<${tag}>incidents</${tag}>`);
  }
});

Deno.test("Dublin Core exposes a script-free article page and the direct PDF as its second identifier", () => {
  const xml = ask("verb=GetRecord&identifier=oai:marinenotesjournal.com:MNJ-2026-001&metadataPrefix=oai_dc");
  const identifiers = [...xml.matchAll(/<dc:identifier>([^<]+)<\/dc:identifier>/g)].map((m) => m[1]);
  assertEquals(identifiers, [articles[0].metadataPageUrl, articles[0].pdfUrl, articles[0].landingPageUrl]);
  assertStringIncludes(xml, `<dc:relation>${articles[0].pdfUrl}</dc:relation>`);
});

Deno.test("missing PDFs and affiliations are not invented", () => {
  const [article] = toPublicArticles([raw(1, { pdfUrl: null })]);
  const dc = handleOai(new URLSearchParams("verb=ListRecords&metadataPrefix=oai_dc"), [article], { baseUrl, now });
  assertEquals([...dc.matchAll(/<dc:identifier>/g)].length, 2);
  assert(!dc.includes("application/pdf"));
  const oa = handleOai(new URLSearchParams("verb=ListRecords&metadataPrefix=oai_openaire"), [article], { baseUrl, now });
  assert(!oa.includes("datacite:affiliation"));
  assert(!oa.includes("oaire:file"));
});

Deno.test("openaire records carry only recommended fields the published record supports", () => {
  const [withFiles] = toPublicArticles([raw(1, {
    pages: "8-25",
    supplementaryFiles: [{ name: "Table S1", url: "/manuscripts/2027/supplementary/S1.pdf" }],
  })]);
  const xml = handleOai(
    new URLSearchParams("verb=GetRecord&metadataPrefix=oai_openaire&identifier=oai:marinenotesjournal.com:MNJ-2026-001"),
    [withFiles],
    { baseUrl, now },
  );
  assertStringIncludes(xml, '<datacite:alternateIdentifier alternateIdentifierType="URL">https://www.marinenotesjournal.com/doi/MNJ-2026-001</datacite:alternateIdentifier>');
  assertStringIncludes(xml, '<datacite:relatedIdentifier relatedIdentifierType="ISSN" relationType="IsPartOf">2979-8841</datacite:relatedIdentifier>');
  assertStringIncludes(xml, 'relationType="IsSupplementedBy">https://www.marinenotesjournal.com/manuscripts/2027/supplementary/S1.pdf<');
  assertStringIncludes(xml, "<datacite:size>18 pages</datacite:size>");
  // No keywords or funding are stored, so neither is emitted.
  assert(!xml.includes("datacite:subject"));
  assert(!xml.includes("fundingReference"));

  const [noPages] = toPublicArticles([raw(2, { pages: "e12" })]);
  const bare = handleOai(
    new URLSearchParams("verb=GetRecord&metadataPrefix=oai_openaire&identifier=oai:marinenotesjournal.com:MNJ-2026-002"),
    [noPages],
    { baseUrl, now },
  );
  assert(!bare.includes("datacite:size"));
  assert(!bare.includes("IsSupplementedBy"));
});

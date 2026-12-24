import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import catalog from "../_shared/publicArticles.json" with { type: "json" };
import { type RawArticle, toPublicArticles } from "../_shared/journalMetadata.ts";
import { handleOai } from "./oai.ts";

const articles = toPublicArticles(catalog.articles as RawArticle[]);
const corrected = articles.find((a) => a.articleId === "MNJ-2026-001")!;
const ids = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `oai:marinenotesjournal.com:MNJ-2026-00${n}`);
const ask = (query: string) =>
  handleOai(new URLSearchParams(query), articles, { baseUrl: "https://example.org/oai" });
const identifiers = (xml: string) => [...xml.matchAll(/<identifier>([^<]+)<\/identifier>/g)].map((m) => m[1]).sort();

for (const [prefix, tag] of [["oai_dc", "dc:creator"], ["oai_openaire", "datacite:creatorName"]]) {
  Deno.test(`${prefix}: all eight records keep their identifiers and carry no academic titles`, () => {
    const xml = ask(`verb=ListRecords&metadataPrefix=${prefix}`);
    assertEquals(identifiers(xml), ids);
    const names = [...xml.matchAll(new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, "g"))].map((m) => m[1]);
    assertEquals(names.length, articles.reduce((n, a) => n + a.authors.length, 0));
    for (const name of names) assert(!/^(dr|prof|doctor|professor)\b/i.test(name), name);
    for (const id of ids) {
      assertStringIncludes(ask(`verb=GetRecord&metadataPrefix=${prefix}&identifier=${id}`), `<identifier>${id}</identifier>`);
    }
  });

  Deno.test(`${prefix}: incremental harvesting with from and until returns the corrected record`, () => {
    const day = corrected.datestamp;
    const xml = ask(`verb=ListRecords&metadataPrefix=${prefix}&from=${day}&until=${day}`);
    assertEquals(identifiers(xml), [corrected.oaiIdentifier]);
    assertStringIncludes(xml, `<datestamp>${day}</datestamp>`);
    assertStringIncludes(xml, ">Maria Fernanda Silva<");
    assertEquals(identifiers(ask(`verb=ListRecords&metadataPrefix=${prefix}&from=${day}`)), [corrected.oaiIdentifier]);
    assertEquals(identifiers(ask(`verb=ListRecords&metadataPrefix=${prefix}&until=2026-12-23`)), ids.slice(1));
  });
}

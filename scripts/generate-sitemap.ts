// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { resolve } from "path";
import { type RawArticle, toPublicArticles } from "../supabase/functions/_shared/journalMetadata";
import { OAI_BASE_URL } from "../src/lib/openMetadata";
import { articleMetadataPage, metadataExport } from "./articleMetadataPages";

const BASE_URL = "https://www.marinenotesjournal.com";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const publicCatalog = JSON.parse(readFileSync(resolve("src/data/articles.json"), "utf-8"));
// Edge deployments only package files under supabase/functions.
writeFileSync(resolve("supabase/functions/_shared/publicArticles.json"), JSON.stringify(publicCatalog, null, 2) + "\n");
const articles = publicCatalog.articles as Array<{
  doi: string;
  publicationDate?: string;
}>;

const issues = JSON.parse(readFileSync(resolve("src/data/issues.json"), "utf-8")).issues as Array<{
  volume: string;
  issue: string;
}>;

const entries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/about", changefreq: "monthly", priority: "0.6" },
  { path: "/submit", changefreq: "monthly", priority: "0.8" },
  { path: "/guidelines", changefreq: "monthly", priority: "0.7" },
  { path: "/editorial-board", changefreq: "monthly", priority: "0.6" },
  { path: "/ai-editorial-model", changefreq: "monthly", priority: "0.6" },
  { path: "/archive", changefreq: "weekly", priority: "0.9" },
  { path: "/metrics", changefreq: "weekly", priority: "0.5" },
  { path: "/doi-search", changefreq: "monthly", priority: "0.5" },
  { path: "/contact", changefreq: "yearly", priority: "0.4" },
  ...issues.map((i) => ({
    path: `/archive/${i.volume}/${i.issue}`,
    changefreq: "monthly" as const,
    priority: "0.7",
  })),
  ...articles.map((a) => ({
    path: `/doi/${a.doi}`,
    lastmod: a.publicationDate,
    changefreq: "yearly" as const,
    priority: "0.8",
  })),
  // Static metadata pages, readable by crawlers that do not run scripts.
  ...articles.map((a) => ({
    path: `/articles/${a.doi}.html`,
    lastmod: a.publicationDate,
    changefreq: "yearly" as const,
    priority: "0.5",
  })),
];

function generateSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries));
// Static article metadata pages and the public metadata export, rebuilt from the catalog each time.
const publicArticles = toPublicArticles(publicCatalog.articles as RawArticle[]);
const articlesDir = resolve("public/articles");
mkdirSync(articlesDir, { recursive: true });
for (const file of readdirSync(articlesDir)) {
  if (file.endsWith(".html")) rmSync(resolve(articlesDir, file));
}
for (const article of publicArticles) {
  writeFileSync(resolve(articlesDir, `${article.articleId}.html`), articleMetadataPage(article));
}
mkdirSync(resolve("public/metadata"), { recursive: true });
writeFileSync(
  resolve("public/metadata/articles.json"),
  JSON.stringify(metadataExport(publicArticles, OAI_BASE_URL), null, 2) + "\n",
);
console.log(`${publicArticles.length} article metadata pages and metadata/articles.json written`);
console.log(`sitemap.xml written (${entries.length} entries)`);

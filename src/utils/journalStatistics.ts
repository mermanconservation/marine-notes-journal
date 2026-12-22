interface PublishedArticle {
  doi: string;
  authors: string;
  volume: string;
  issue: string;
}

/** Counts the published catalog, not submissions or unverified audience estimates. */
export function journalStatistics(articles: readonly PublishedArticle[]) {
  const publications = [...new Map(articles.map(article => [article.doi, article])).values()];
  const authors = new Set(publications.flatMap(article => article.authors
    .split(",")
    .map(author => author.trim().replace(/\s+/g, " ").toLocaleLowerCase())
    .filter(Boolean)));

  return {
    publishedArticles: publications.length,
    contributingAuthors: authors.size,
    volumes: new Set(publications.map(article => article.volume)).size,
    issues: new Set(publications.map(article => `${article.volume}:${article.issue}`)).size,
  };
}
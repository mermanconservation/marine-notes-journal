import { expect, test } from "bun:test";
import { journalStatistics } from "../src/utils/journalStatistics";

const article = (doi: string, authors: string, volume = "1", issue = "1") => ({ doi, authors, volume, issue });

test("published articles are counted once per article identity", () => {
  expect(journalStatistics([article("A", "Jane Roe"), article("A", "Jane Roe"), article("B", "John Doe")]).publishedArticles).toBe(2);
});

test("contributing authors are distinct nonempty names across publications", () => {
  expect(journalStatistics([article("A", "Jane Roe, John Doe"), article("B", " jane  roe, Ann Poe, ")]).contributingAuthors).toBe(3);
});

test("volumes and issues count only those containing published articles", () => {
  expect(journalStatistics([article("A", "Jane Roe"), article("B", "John Doe", "1", "2"), article("C", "Ann Poe", "2", "1")])).toEqual({
    publishedArticles: 3, contributingAuthors: 3, volumes: 2, issues: 3,
  });
});

test("an empty catalog has zero statistics", () => {
  expect(journalStatistics([])).toEqual({ publishedArticles: 0, contributingAuthors: 0, volumes: 0, issues: 0 });
});
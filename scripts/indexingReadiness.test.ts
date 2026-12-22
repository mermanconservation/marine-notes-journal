import { expect, test } from "bun:test";
import { endogenyByIssue, publishingHistoryDays } from "../src/utils/indexingReadiness";

const team = ["Christos Taklis", "Oliver Taylor"];
const article = (authors: string, volume = "1", issue = "1") => ({ authors, type: "Research Article", volume, issue });

test("an issue where more than 25% of articles have an editor as author exceeds the DOAJ limit", () => {
  const [issue] = endogenyByIssue(
    [article("Christos Taklis"), article("Dr. Oliver Taylor, Jane Roe"), article("Jane Roe"), article("John Doe")],
    team,
  );
  expect(issue.editorAuthored).toBe(2);
  expect(issue.percent).toBe(50);
  expect(issue.exceedsLimit).toBe(true);
});

test("exactly 25% editor-authored articles stays within the DOAJ limit", () => {
  const [issue] = endogenyByIssue(
    [article("Christos Taklis"), article("Jane Roe"), article("John Doe"), article("Ann Poe")],
    team,
  );
  expect(issue.percent).toBe(25);
  expect(issue.exceedsLimit).toBe(false);
});

test("issues are measured separately", () => {
  const issues = endogenyByIssue([article("Christos Taklis", "1", "1"), article("Jane Roe", "2", "1")], team);
  expect(issues.map((i) => [i.volume, i.percent])).toEqual([["1", 100], ["2", 0]]);
});

test("publishing history counts days since the first publication", () => {
  const articles = [{ ...article("Jane Roe"), publicationDate: "2026-01-01" }, { ...article("John Doe"), publicationDate: "2026-06-01" }];
  expect(publishingHistoryDays(articles, new Date("2027-01-02"))).toBe(366);
});

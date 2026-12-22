// Indexing readiness assessment shown in the admin panel.
// Every finding states what the site or submission system actually shows.
// It must never assert human approval, review records or compliance that does not exist,
// and conflicts with the AI-led editorial model are reported, never resolved by changing the model.
import articlesData from "@/data/articles.json";
import {
  DOAJ_ENDOGENY_LIMIT_PERCENT,
  endogenyByIssue,
  publishingHistoryDays,
  type ReadinessArticle,
} from "@/utils/indexingReadiness";

export type Indexer = "DOAJ" | "Scopus" | "Web of Science";
export type ReadinessStatus = "conflict" | "gap" | "partial" | "unverified" | "met";

export interface ReadinessItem {
  id: string;
  indexers: Indexer[];
  requirement: string;
  status: ReadinessStatus;
  finding: string;
  nextStep: string;
}

/** Date the indexers' published criteria were last read (DD/MM/YYYY). */
export const CRITERIA_REVIEWED_ON = "22/12/2026";

export const CRITERIA_SOURCES = [
  { label: "DOAJ – Guide to applying", url: "https://doaj.org/apply/guide/" },
  { label: "DOAJ – Transparency & best practice", url: "https://doaj.org/apply/transparency/" },
  { label: "Scopus – Title suggestion eligibility", url: "https://suggestor.step.scopus.com/suggest-title/step-1" },
  {
    label: "Web of Science – Journal evaluation criteria",
    url: "https://clarivate.com/academia-government/scientific-and-academic-research/research-discovery-and-referencing/web-of-science/web-of-science-core-collection/editorial-selection-process/journal-evaluation-process-selection-criteria/",
  },
];

/** Human members listed on the Editorial Board page (keep in step with that page). */
export const HUMAN_EDITORIAL_TEAM = [
  { name: "Charlotte Hayers", affiliation: "University of Bristol" },
  { name: "Christos Taklis", affiliation: "Merman Conservation Expeditions Ltd" },
  { name: "Elisabeth Brown", affiliation: "" },
  { name: "Oliver Taylor", affiliation: "" },
];

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export function buildReadinessItems(today: Date = new Date()): ReadinessItem[] {
  const articles = (articlesData as { articles: ReadinessArticle[] }).articles;
  const endogeny = endogenyByIssue(articles, HUMAN_EDITORIAL_TEAM.map((m) => m.name));
  const latestTwo = endogeny.slice(-2);
  const endogenyExceeded = latestTwo.some((i) => i.exceedsLimit);
  const historyDays = publishingHistoryDays(articles, today);
  const newsCount = articles.filter((a) => /news/i.test(a.type)).length;
  const withoutAffiliation = HUMAN_EDITORIAL_TEAM.filter((m) => !m.affiliation).map((m) => m.name);
  const boardAuthored = endogeny.reduce((sum, i) => sum + i.editorAuthored, 0);
  const historyMet = historyDays > 365 || articles.length - newsCount >= 10;

  return [
    {
      id: "eic-identity",
      indexers: ["DOAJ", "Web of Science"],
      requirement:
        "Every editor, including the editor-in-chief, is named with an institutional affiliation; Web of Science also requires country and that each is identifiable and contactable.",
      status: "conflict",
      finding:
        "The editor-in-chief is an AI system, listed as “AI Editor” with the journal as its affiliation and “Global” as its location. It is not a person and has no institutional affiliation. This is a direct conflict with the journal's AI-led editorial architecture.",
      nextStep:
        "Not resolved by changing the model. Options for the publisher to decide: apply with full disclosure and accept the risk of refusal; or ask each indexer in writing how it treats an AI editor-in-chief before applying. Any change to the AI editor-in-chief position needs explicit publisher approval.",
    },
    {
      id: "eic-responsibility",
      indexers: ["DOAJ"],
      requirement: "The editor-in-chief is responsible for the content of the entire journal, including special issues.",
      status: "conflict",
      finding:
        "An AI system cannot hold legal or professional responsibility. Responsibility for published content rests with the publisher, Merman Conservation Expeditions Ltd. DOAJ states this rule for special issues; the journal has published none.",
      nextStep:
        "Keep the publisher's accountability stated on the “AI-led editorial model” page. Decide, with publisher approval, how responsibility would be described before any special issue is planned.",
    },
    {
      id: "ai-decisions",
      indexers: ["DOAJ", "Scopus", "Web of Science"],
      requirement: "Indexer position on an AI system issuing editorial outcomes.",
      status: "unverified",
      finding:
        "The published criteria read on the date above do not state a position on editorial outcomes issued by an AI system. No assumption of acceptance or refusal has been made.",
      nextStep: "Ask each indexer directly before applying and keep their written replies.",
    },
    {
      id: "peer-review-records",
      indexers: ["DOAJ", "Scopus", "Web of Science"],
      requirement:
        "All articles pass peer review before publication. DOAJ requires at least two independent reviewers per article; Web of Science requires external peer review of primary research; Scopus requires peer-reviewed content.",
      status: "gap",
      finding:
        `The publisher states that editorial board members act as the reviewers. The submission system stores AI assessments and editor actions only: it holds no reviewer reports or recommendations, and the AI review can mark a manuscript as accepted (average score of 75 or more) without one being recorded. ${boardAuthored} of ${articles.length} published articles have a board member as an author, which leaves at most ${HUMAN_EDITORIAL_TEAM.length - 1} other board members to review them. Indexers may not regard board members as external reviewers.`,
      nextStep:
        "Keep each reviewer's report, name and date as evidence, with two reviewers per article who are not authors of it. Consider inviting reviewers from outside the board. Records must not be created retrospectively.",
    },
    {
      id: "endogeny",
      indexers: ["DOAJ"],
      requirement: `No more than ${DOAJ_ENDOGENY_LIMIT_PERCENT}% of research papers in each of the latest two issues have an editor, board member or reviewer as an author.`,
      status: endogenyExceeded ? "gap" : "met",
      finding:
        latestTwo
          .map(
            (i) =>
              `Volume ${i.volume}, Issue ${i.issue}: ${i.editorAuthored} of ${i.total} articles (${i.percent}%) have an editorial board member as an author.`,
          )
          .join(" ") + " Calculated from the published archive and the Editorial Board page.",
      nextStep: endogenyExceeded
        ? "Publish more articles from authors outside the editorial team before applying. Board-authored submissions should be handled by someone other than the author."
        : "Keep the share at or below the limit in every issue.",
    },
    {
      id: "board",
      indexers: ["DOAJ", "Web of Science"],
      requirement:
        "The editorial board is listed with the name and institutional affiliation of every member. DOAJ recommends at least five editors, not all from one institution.",
      status: "gap",
      finding: `The Editorial Board page lists ${HUMAN_EDITORIAL_TEAM.length} human members.${
        withoutAffiliation.length
          ? ` No institutional affiliation is shown for ${list(withoutAffiliation)}.`
          : ""
      } Countries are shown as city and UK only.`,
      nextStep:
        "Add the real affiliation and country of each member, and invite further qualified members. Only list people who have agreed to serve.",
    },
    {
      id: "misleading",
      indexers: ["DOAJ", "Web of Science"],
      requirement:
        "The website contains no misleading information. DOAJ forbids references to Impact Factors or rankings the journal does not hold.",
      status: "partial",
      finding:
        "The About page calculates article, author, volume and issue counts from the published catalog. Unsupported country, Impact Factor, 100th-article and six-continent claims have been removed, along with unverified timeline milestones.",
      nextStep: "Keep statistics tied to published records and add milestones only when verified. Evidence for the journal's priority claim is tracked separately.",
    },
    {
      id: "rights",
      indexers: ["DOAJ"],
      requirement: "Copyright terms are stated clearly, separately from the website's own, and never as “All rights reserved”.",
      status: "gap",
      finding:
        "The site footer says “All rights reserved” next to the CC BY 4.0 licence. Copyright terms for articles appear only inside the submission form.",
      nextStep: "Remove “All rights reserved” and publish a short copyright statement for articles.",
    },
    {
      id: "publisher-info",
      indexers: ["DOAJ", "Web of Science"],
      requirement:
        "The publisher's name, physical address (not a P.O. Box) and website are shown, with a named contact and a journal email address.",
      status: "gap",
      finding:
        "Merman Conservation Expeditions Ltd and editor@marinenotesjournal.com are shown. No publisher address, website link or named contact person appears on the site.",
      nextStep: "Provide the registered address, the publisher's website and the name of the contact person.",
    },
    {
      id: "frequency",
      indexers: ["Scopus", "Web of Science"],
      requirement: "The journal states its publication frequency, or that it publishes continuously, and keeps to it.",
      status: "gap",
      finding: "No publication frequency is stated on the site.",
      nextStep: "State the real schedule (for example, one volume a year with articles added as they are accepted).",
    },
    {
      id: "ethics-statement",
      indexers: ["Scopus", "Web of Science"],
      requirement: "A public publication ethics and malpractice statement, with any third-party principles (such as COPE) linked.",
      status: "partial",
      finding:
        "Author Guidelines list ethical requirements, and the “AI-led editorial model” page covers integrity safeguards, errors and disputes. There is no single ethics and malpractice statement, and no corrections or retractions policy page.",
      nextStep: "Approve a dedicated ethics statement. The errors and disputes text on the new page is a draft awaiting publisher confirmation.",
    },
    {
      id: "review-description",
      indexers: ["DOAJ", "Scopus", "Web of Science"],
      requirement: "The type and details of the peer review process are stated clearly on the website.",
      status: "partial",
      finding:
        "Author Guidelines and the “AI-led editorial model” page describe AI screening followed by double-blind peer review. The new page states that board members act as reviewers; Author Guidelines still say “international experts”.",
      nextStep: "Confirm the double-blind wording is accurate when reviewers are board members, and align Author Guidelines with it.",
    },
    {
      id: "history",
      indexers: ["DOAJ", "Scopus"],
      requirement:
        "DOAJ: at least five research articles a year, and more than one year of publishing or ten open access research articles. Scopus: an established publication history and regular publication.",
      status: historyMet ? "partial" : "gap",
      finding: `${articles.length} items published over ${historyDays} days, of which ${newsCount} are Conservation News rather than research. Scopus does not state a minimum length on its eligibility form.`,
      nextStep: historyMet
        ? "The DOAJ minimum is reached. A longer record will strengthen Scopus and Web of Science applications."
        : "Wait until the journal has more than one full year of publishing or ten research articles before applying to DOAJ.",
    },
    {
      id: "author-affiliations",
      indexers: ["Web of Science"],
      requirement: "Names and institutional affiliations, including country, of all authors; an email address for corresponding authors.",
      status: "unverified",
      finding: "Article pages show author names and ORCID iDs but not affiliations. The PDFs have not been checked for this.",
      nextStep: "Confirm each PDF carries affiliations and a corresponding author email, and consider showing affiliations on article pages.",
    },
    {
      id: "issn",
      indexers: ["DOAJ", "Scopus", "Web of Science"],
      requirement: "A registered ISSN, confirmed at issn.org and displayed on the website with a matching journal title.",
      status: "met",
      finding: "ISSN 2979-8841 (Online) is displayed across the site. The issn.org record itself has not been checked from here.",
      nextStep: "Confirm the title on issn.org reads exactly “Marine Notes Journal”.",
    },
    {
      id: "open-access",
      indexers: ["DOAJ"],
      requirement:
        "Immediate open access under an open licence, no registration to read, one unique address per article, full text in HTML or PDF.",
      status: "met",
      finding: "Every article has its own page and a free PDF under CC BY 4.0, readable without an account.",
      nextStep: "Add a short open access statement that uses DOAJ's definition.",
    },
    {
      id: "charges",
      indexers: ["DOAJ"],
      requirement: "All author charges are stated, including when there are none.",
      status: "met",
      finding: "Author Guidelines state there are no mandatory fees and describe the optional £20 donation.",
      nextStep: "None.",
    },
    {
      id: "scope-language",
      indexers: ["DOAJ", "Scopus", "Web of Science"],
      requirement: "Aims and scope and instructions for authors are public; titles and abstracts are in English.",
      status: "met",
      finding: "The About and Author Guidelines pages cover scope and instructions. All published titles and abstracts are in English.",
      nextStep: "None.",
    },
  ];
}

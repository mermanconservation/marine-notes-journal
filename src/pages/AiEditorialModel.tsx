import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const model = [
  { part: "AI editor-in-chief", detail: "Leads the editorial process and issues the first editorial outcome on every submission." },
  { part: "AI-led editorial management", detail: "Runs the submission workflow from receipt to outcome, and records each step." },
  { part: "AI-powered manuscript screening", detail: "Six automated checks applied in the same way to every manuscript." },
  { part: "AI-assisted editorial coordination", detail: "Prepares reports, notes to authors and publication details for the human team." },
  { part: "Independent human scientific peer reviewers", detail: "Judge the science, separately from the AI editorial management. Members of the editorial board currently act as the reviewers." },
  { part: "Human scientific editorial board", detail: "Marine scientists who can review, override and act on any AI outcome." },
  { part: "Publisher accountability", detail: "Merman Conservation Expeditions Ltd is accountable for everything the journal publishes." },
];

const checks = [
  { name: "Scope", detail: "Whether the work fits the journal, the declared manuscript type and its word limit." },
  { name: "Language", detail: "Clarity of English, SI units and correctly formatted species names." },
  { name: "Structure", detail: "Whether the required sections for the manuscript type are present." },
  { name: "Ethics", detail: "Permits, ethical approval, conflicts of interest and data availability statements." },
  { name: "Originality", detail: "Signs of duplicated or unoriginal content." },
  { name: "References", detail: "Each DOI and link is checked against Crossref, DataCite and the DOI resolver." },
];

const outcomes = [
  { score: "75 or above", result: "Accepted by the AI editor-in-chief and prepared for the human editorial team." },
  { score: "60 to 74", result: "Referred to a human editor, who decides whether to accept, request revision or reject." },
  { score: "Below 60", result: "Declined, with the reasons listed so that authors can revise and resubmit." },
];

const aiTasks = [
  "Checking scope, manuscript type and length",
  "Checking language, units and species names",
  "Checking structure against the manuscript type",
  "Checking ethics, conflict of interest and data statements",
  "Screening for originality",
  "Verifying references against public registries",
  "Scoring each check and issuing the first editorial outcome",
  "Writing the editorial note sent to the author",
];

const humanTasks = [
  "Independent scientific peer review of the manuscript",
  "Reading the full AI report and overriding any AI outcome",
  "Deciding manuscripts that the AI editor-in-chief refers",
  "Requesting revisions and handling author correspondence",
  "Carrying out publication: no article is published automatically",
  "Investigating errors, complaints and disputes",
];

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-12">
    <h2 className="font-academic text-2xl lg:text-3xl font-semibold mb-4">{title}</h2>
    <div className="space-y-4 text-muted-foreground leading-relaxed">{children}</div>
  </section>
);

const AiEditorialModel = () => (
  <div className="min-h-screen bg-background py-12">
    <Helmet>
      <title>AI-led editorial model | Marine Notes Journal</title>
      <meta
        name="description"
        content="How the AI editor-in-chief of Marine Notes Journal operates, what independent human peer reviewers do, and how the publisher stays accountable for published content."
      />
      <link rel="canonical" href="https://www.marinenotesjournal.com/ai-editorial-model" />
    </Helmet>
    <div className="container mx-auto px-4">
      <div className="max-w-4xl mx-auto">
        <header className="text-center">
          <Badge variant="secondary" className="mb-4">Editorial policy</Badge>
          <h1 className="font-academic text-4xl lg:text-5xl font-semibold mb-4">AI-led editorial model</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Marine Notes Journal is the first AI-led and peer-reviewed marine science journal. An AI editor-in-chief manages
            the editorial process. Independent human scientists review the science. The publisher is accountable for
            what is published.
          </p>
        </header>

        <Section title="The editorial model">
          <p>
            The AI editor-in-chief is a permanent part of how this journal works, not a support tool. Editorial
            management and scientific peer review are kept separate: the first is led by AI, the second is carried out
            by people.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {model.map((item) => (
              <Card key={item.part}>
                <CardContent className="p-5">
                  <h3 className="font-semibold text-foreground mb-1">{item.part}</h3>
                  <p className="text-sm">{item.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </Section>

        <Section title="How the AI editor-in-chief operates">
          <p>
            Every submission receives the same six checks. Each check gives a score out of 100, a short summary and a
            list of any issues found. The six scores are averaged to give the first editorial outcome.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {checks.map((check, index) => (
              <Card key={check.name}>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-primary mb-1">Check {index + 1}</p>
                  <h3 className="font-semibold text-foreground mb-1">{check.name}</h3>
                  <p className="text-sm">{check.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Outcomes by average score</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                {outcomes.map((outcome) => (
                  <div key={outcome.score} className="grid gap-1 py-3 sm:grid-cols-4">
                    <dt className="font-semibold text-foreground">{outcome.score}</dt>
                    <dd className="text-sm sm:col-span-3">{outcome.result}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <p>
            Authors receive the outcome, the score for each check and the reasons in their dashboard. They are told
            that the AI assessment is preliminary.
          </p>
        </Section>

        <Section title="Who does what">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Performed by AI</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm list-disc pl-5">
                  {aiTasks.map((task) => <li key={task}>{task}</li>)}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Performed by people</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm list-disc pl-5">
                  {humanTasks.map((task) => <li key={task}>{task}</li>)}
                </ul>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section title="Independent scientific peer review">
          <p>
            AI screening is not peer review. Scientific peer review is carried out by people: members of the journal's
            human scientific editorial board act as the reviewers for each manuscript. Under the journal's policy the
            review is double-blind. Reviewers assess the methods, the evidence and whether the conclusions follow from
            the results.
          </p>
          <p>
            Reviewer recommendations are advisory to the editorial decision. A screening score does not replace a
            reviewer's scientific judgement, and the AI editor-in-chief does not write, edit or alter reviewer reports.
          </p>
        </Section>

        <Section title="Human oversight that exists today">
          <p>We describe only the oversight that is in place.</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Human editors see the full AI report for every submission and can override any AI outcome.</li>
            <li>Manuscripts scoring 60 to 74 are always decided by a human editor.</li>
            <li>No article is published automatically. A human editor or administrator carries out each publication.</li>
            <li>Every editorial action is recorded with its date in the submission's history.</li>
          </ul>
          <p>
            The online submission system currently records AI assessments and editor actions. It does not yet hold a
            structured record of reviewer reports.
          </p>
        </Section>

        <Section title="Protecting scientific integrity">
          <ul className="list-disc pl-5 space-y-2">
            <li>References are verified against public registries, so invented or broken citations are identified.</li>
            <li>Ethics, permit, conflict of interest and data availability statements are checked on every submission.</li>
            <li>The same checks and thresholds apply to every author, including members of the editorial board.</li>
            <li>Authors must disclose their own use of AI tools and remain responsible for their work.</li>
            <li>AI editorial outcomes are disclosed to authors as AI outcomes, never presented as human decisions.</li>
          </ul>
        </Section>

        <Section title="Benefits and limitations">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Benefits</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm list-disc pl-5">
                  <li>Authors receive a first outcome within minutes rather than weeks.</li>
                  <li>Every manuscript is assessed against the same published criteria.</li>
                  <li>Each outcome comes with written reasons and scores.</li>
                  <li>Every reference is checked, which is rarely possible by hand.</li>
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Limitations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm list-disc pl-5">
                  <li>AI can be wrong. It may flag a valid reference or miss a flaw in the science.</li>
                  <li>It cannot inspect raw data, specimens or fieldwork.</li>
                  <li>It cannot judge the novelty or importance of a finding as a specialist can.</li>
                  <li>It cannot hold legal or professional responsibility. That stays with people.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section title="Errors and disputes">
          <p>
            Authors who believe an AI assessment is mistaken can write to{" "}
            <a href="mailto:editor@marinenotesjournal.com" className="text-primary hover:underline">
              editor@marinenotesjournal.com
            </a>
            . A human editor examines the AI report and the manuscript, and can run the review again or override the
            outcome. Matters that remain unresolved are referred to the publisher.
          </p>
          <p>
            Concerns about a published article can be sent to the same address by anyone. The publisher is responsible
            for investigating them and for any correction or retraction that follows.
          </p>
        </Section>

        <Section title="Accountability">
          <p>
            Marine Notes Journal (ISSN 2979-8841) is published by Merman Conservation Expeditions Ltd. The publisher is
            accountable for all published content and for the conduct of the editorial process, including the work of
            the AI editor-in-chief. Any change to the journal's AI editorial structure requires the publisher's explicit
            approval.
          </p>
          <p>
            The people involved are listed on the{" "}
            <Link to="/editorial-board" className="text-primary hover:underline">Editorial Board</Link> page. Requirements
            for authors are in the{" "}
            <Link to="/guidelines" className="text-primary hover:underline">Author Guidelines</Link>.
          </p>
        </Section>
      </div>
    </div>
  </div>
);

export default AiEditorialModel;

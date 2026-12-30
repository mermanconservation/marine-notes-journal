const BriefingPaperGuidance = () => (
  <div
    className="rounded-md border border-primary/20 bg-primary/5 p-4 text-sm"
    role="note"
    data-testid="briefing-paper-guidance"
  >
    <h3 className="font-medium mb-2">Briefing Paper requirements</h3>
    <p className="text-muted-foreground mb-3">
      Prepared by experts, Briefing Papers present detailed, authoritative, peer-reviewed syntheses
      of current knowledge on topics of wider public interest in marine science. They should be
      accessible to specialists, non-specialists and the general public.
    </p>
    <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
      <li>Inform and promote discussion of a topical, controversial or poorly understood subject.</li>
      <li>Provide a detailed review of current literature and a synthesis of the field; IMRAD structure is not required.</li>
      <li>Keep the main review within 10,000 words, excluding the abstract, keywords, references and non-technical summary.</li>
      <li>Include a 3–4 page non-technical summary with the submission, either in the manuscript or as a supplementary file.</li>
      <li>Multiple authors with contrasting expertise are typical and encouraged, but not mandatory.</li>
    </ul>
  </div>
);

export default BriefingPaperGuidance;

import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useJournalIndexes } from "@/hooks/useJournalIndexes";
import { openAlexIndex, metricText, type JournalIndex } from "@/lib/journalIndexes";
import { formatDate } from "@/lib/utils";

function IndexLogo({ entry }: { entry: JournalIndex }) {
  const [failed, setFailed] = useState(false);
  return entry.logo_url && !failed ? <img src={entry.logo_url} alt={`${entry.name} logo`} onError={() => setFailed(true)} className="mb-4 h-14 max-w-full object-contain object-left" /> : null;
}
function IndexCopernicusCard({ entry }: { entry: JournalIndex }) {
  return <Card data-testid="index-copernicus-card">
    <CardHeader>
      <IndexLogo entry={entry} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{entry.name}</CardTitle>
        <Badge variant={entry.status === "indexed" ? "default" : "outline"}>{entry.status === "indexed" ? "Indexed" : "Registered"}</Badge>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm font-medium">eISSN 2979-8841</p>
      <p className="text-muted-foreground">{entry.description}</p>
      <Button asChild className="w-fit">
        <a href={entry.profile_url} target="_blank" rel="noopener noreferrer">View journal profile<span className="sr-only"> in {entry.name}</span></a>
      </Button>
    </CardContent>
  </Card>;
}
export default function IndexDirectory({ compact = false }: { compact?: boolean }) {
  const query = useJournalIndexes();
  const entries = query.data ?? [openAlexIndex];
  return <section aria-label="Indexing and Abstracting" className="space-y-5">
    <h2 className="font-academic text-3xl font-semibold">Indexing and Abstracting</h2>
    <p className="text-muted-foreground">Where the journal is discoverable. Registration is distinguished from confirmed indexing; external figures are reported only with a source and date.</p>
    {query.isError && <p role="status" className="text-sm text-muted-foreground">The directory could not be refreshed. Showing the confirmed OpenAlex profile from the website catalog.</p>}
    <div className="grid gap-5 md:grid-cols-2">
      {entries.map(entry => entry.slug === "index-copernicus" ? <IndexCopernicusCard key={entry.id} entry={entry} /> : <Card key={entry.id}>
        <CardHeader><IndexLogo entry={entry} /><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{entry.name}</CardTitle><Badge variant={entry.status === "indexed" ? "default" : "outline"}>{entry.status === "indexed" ? "Indexed" : "Registered — indexing not confirmed"}</Badge></div></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">{entry.description}</p>
          <a href={entry.profile_url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">View journal profile<span className="sr-only"> in {entry.name}</span></a>
          {!compact && entry.slug === "openalex" && entry.profile_url === openAlexIndex.profile_url && entry.status === "indexed" ? <div className="rounded-md border p-4"><p className="text-sm text-muted-foreground">OpenAlex metrics are checked manually by an administrator; no automatic check runs when this page is opened.</p></div> : !compact && <div className="rounded-md border p-4"><p className="mb-2 text-sm text-muted-foreground">Automatic connection not yet configured for this index.</p><p className="text-sm text-muted-foreground">{entry.metric_label || "Verified external metrics"}</p><p className="text-xl font-semibold">{metricText(entry)}</p>{entry.metric_value !== null && entry.metric_checked_on && <p className="mt-2 text-sm text-muted-foreground">Checked {formatDate(entry.metric_checked_on)} · <a className="underline" href={entry.metric_source_url} target="_blank" rel="noopener noreferrer">Metric source</a></p>}</div>}
        </CardContent>
      </Card>)}
    </div>
    {entries.length === 0 && <p>No index entries have been added.</p>}
    <Link to={compact ? "/indexing" : "/metrics"} className="inline-block text-primary underline">{compact ? "View all indexes and metrics" : "View scientific metrics and article citations"}</Link>
  </section>;
}

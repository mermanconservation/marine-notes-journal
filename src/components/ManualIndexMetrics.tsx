import { useMutation } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Metrics = { works: number | null; citations: number | null; hIndex: number | null; i10Index: number | null; checkedAt: string; sourceUrl: string } | null;
type MetricsResponse = { status: string; metrics: Metrics };

export default function ManualIndexMetrics() {
  const check = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("index-metrics", { body: { provider: "openalex" } });
      if (error) throw error;
      return data as MetricsResponse;
    },
  });
  const metrics = check.data?.metrics;

  return <Card className="mb-6" data-testid="manual-openalex-metrics">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-lg"><RefreshCw className="h-5 w-5" />Manual OpenAlex metrics</CardTitle>
      <p className="text-sm text-muted-foreground">No automatic check runs when the indexing page is opened. Use the button below to retrieve the latest OpenAlex figures.</p>
    </CardHeader>
    <CardContent className="space-y-4">
      <Button type="button" onClick={() => check.mutate()} disabled={check.isPending}>
        <RefreshCw className={check.isPending ? "animate-spin" : undefined} />
        {check.isPending ? "Checking OpenAlex…" : "Check OpenAlex metrics"}
      </Button>
      {check.isError && <p role="alert" className="text-sm text-destructive">The manual OpenAlex check could not be completed. Try again.</p>}
      {!check.isPending && !metrics && <p className="text-sm text-muted-foreground">{check.isSuccess ? "Not yet available — OpenAlex could not report figures at this manual check." : "Not yet checked. No request has been made."}</p>}
      {metrics && <>
        <dl className="grid grid-cols-2 gap-4">{[["Works in OpenAlex", metrics.works], ["Citations in OpenAlex", metrics.citations], ["h-index", metrics.hIndex], ["i10-index", metrics.i10Index]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-lg font-semibold">{value === null ? "Not yet available" : Number(value).toLocaleString("en-GB")}</dd></div>)}</dl>
        <p className="text-xs text-muted-foreground">Checked {formatDateTime(metrics.checkedAt)} · <a href={metrics.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">OpenAlex data source</a></p>
      </>}
      <p className="text-xs text-muted-foreground">These are OpenAlex’s journal-level figures, not the journal’s publication totals or per-article counts. A journal profile may exist before its works have been added. Manual checks use a 15-minute cache.</p>
    </CardContent>
  </Card>;
}

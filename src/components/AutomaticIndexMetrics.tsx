import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/utils";
export default function AutomaticIndexMetrics() {
  const query = useQuery({
    queryKey: ["automatic-index-metrics", "openalex"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("index-metrics", { body: { provider: "openalex" } });
      if (error) throw error;
      return data as { status: string; metrics: { works: number | null; citations: number | null; hIndex: number | null; i10Index: number | null; checkedAt: string; sourceUrl: string } | null };
    },
    staleTime: 15 * 60 * 1000,
    retry: false,
  });
  const metrics = query.data?.metrics;
  return <section aria-label="Automatic OpenAlex metrics" className="space-y-3 rounded-md border p-4">
    <h3 className="font-semibold">Automatic OpenAlex metrics</h3>
    {query.isLoading ? <p className="text-sm">Checking OpenAlex…</p> : !metrics ? <p className="text-sm text-muted-foreground">Not yet available — OpenAlex could not report figures at this check.</p> : <><dl className="grid grid-cols-2 gap-4">{[["Works in OpenAlex", metrics.works], ["Citations in OpenAlex", metrics.citations], ["h-index", metrics.hIndex], ["i10-index", metrics.i10Index]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-lg font-semibold">{value === null ? "Not yet available" : Number(value).toLocaleString("en-GB")}</dd></div>)}</dl><p className="text-xs text-muted-foreground">Checked {formatDateTime(metrics.checkedAt)} · <a href={metrics.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">OpenAlex data source</a></p></>}
    <p className="text-xs text-muted-foreground">These are OpenAlex’s journal-level figures, not the journal’s publication totals or per-article counts. A journal profile may exist before its works have been added. Checked automatically when this page is opened; results are cached for 15 minutes.</p>
  </section>;
}
